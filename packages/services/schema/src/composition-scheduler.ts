import * as path from 'node:path';
import { Worker } from 'node:worker_threads';
import fastq from 'fastq';
import { trace, type Span } from '@hive/service-common';
import * as Sentry from '@sentry/node';
import { registerWorkerLogging, type Logger } from '../../api/src/modules/shared/providers/logger';
import type {
  CompositionEvent,
  CompositionResultEvent,
  ErrorResultEvent,
} from './composition-worker';
import { WASM_MEMORY_LIMIT_ERROR_CODE, WORKER_OUT_OF_MEMORY_ERROR_CODE } from './lib/memory-limit';
import {
  COMPOSITION_MEMORY_NEAR_LIMIT_RATIO,
  compositionFederationDurationMS,
  compositionQueuedLevel,
  compositionQueueDurationMS,
  compositionQueueWaitPeakMS,
  compositionTotalDurationMS,
  compositionWorkerDurationMS,
  compositionWorkerMemoryNearLimitCounter,
  compositionWorkerMemoryPeakBytes,
  compositionWorkerMemoryPeakRatio,
  compositionWorkerOutOfMemoryCounter,
  compositionWorkersBusyLevel,
  compositionWorkersGauge,
  type CompositionKind,
} from './metrics';

/**
 * A worker whose WebAssembly memory exceeds this share of its limit after a task is replaced.
 * WebAssembly memory never shrinks, so without this every worker that once composed a large graph
 * would keep its memory, and a pod would hold the limit of every worker even while idle.
 */
const WASM_MEMORY_RECYCLE_RATIO = 0.5;

const MB = 1024 * 1024;

export type CompositionWorkerConfig = {
  /** The amount of parallel worker threads. */
  count: number;
  /** The JS heap limit of each worker thread. */
  maxOldGenerationSizeMb: number;
  /**
   * The WebAssembly memory limit of native composition in each worker thread. Set by the worker
   * itself (see `createCompositionWorker`); used here to measure the memory relative to it.
   */
  maxWasmMemoryMb: number;
};

type WorkerRunArgs = {
  data: CompositionEvent['data'];
  requestId: string;
  abortSignal: AbortSignal;
  /** Span of the request that queued the task; the queue callback may run in another request's context. */
  span?: Span;
};

type Task = Omit<PromiseWithResolvers<CompositionResultEvent>, 'promise'>;

export type CompositionTaskResult = CompositionResultEvent['data'] & {
  /**
   * Peak memory of the worker while composing, relative to its limit: the larger of the JS heap's
   * (`COMPOSITION_WORKER_MAX_OLD_GENERATION_SIZE_MB`) and the WebAssembly memory's
   * (`COMPOSITION_WORKER_MAX_WASM_MEMORY_MB`). `null` if the worker did not measure it.
   */
  memoryPeakRatio: number | null;
};

type WorkerInterface = {
  readonly isIdle: boolean;
  name: string;
  /** Run a task on the worker. */
  run: (
    args: WorkerRunArgs,
  ) => Promise<{ result: CompositionTaskResult; composition: CompositionKind }>;
  /**
   * Once the worker is being replaced: resolves when its thread has exited and its replacement is
   * in its slot. `null` until then.
   */
  readonly replacement: Promise<void> | null;
  /** Terminate the worker thread. */
  terminate: () => Promise<void>;
};

type QueueData = {
  args: WorkerRunArgs;
  addedToQueueTime: number;
  /** Settled as soon as the task is done, while its queue slot may still wait for a replacement. */
  result: PromiseWithResolvers<CompositionTaskResult>;
};

export class CompositionScheduler {
  private logger: Logger;
  private config: CompositionWorkerConfig;
  private workerScriptPath: string;
  /** List of all workers */
  private workers: Array<WorkerInterface>;
  private closed = false;

  private queue: fastq.queueAsPromised<QueueData, void>;

  constructor(
    logger: Logger,
    config: CompositionWorkerConfig,
    workerScriptPath = path.join(__dirname, 'composition-worker-main.js'),
  ) {
    this.config = config;
    this.workerScriptPath = workerScriptPath;
    this.logger = logger.child({ source: 'CompositionScheduler' });
    const workers = Array.from({ length: config.count }, (_, i) => this.createWorker(i));
    this.workers = workers;

    compositionWorkersGauge.set(config.count);

    /**
     * Resolves once a worker may have become idle: a slot whose worker is being replaced has none
     * until the old thread has exited, which a task that was not running on it (e.g. after a crash
     * of an idle worker) waits for.
     */
    function workerReplaced(): Promise<void> {
      const replacements = workers.flatMap(worker => worker.replacement ?? []);
      if (replacements.length === 0) {
        throw new Error('No idle worker found.');
      }
      return Promise.race(replacements);
    }

    this.queue = fastq.promise(
      async function queue(data) {
        compositionQueuedLevel.dec();
        let worker: WorkerInterface | undefined;
        try {
          // Let's not process aborted requests
          if (data.args.abortSignal.aborted) {
            throw data.args.abortSignal.reason;
          }
          let idle = workers.find(worker => worker.isIdle);
          while (!idle) {
            await workerReplaced();
            idle = workers.find(worker => worker.isIdle);
          }
          // From finding the worker to `run` taking it, nothing may yield: another task would
          // find the same idle worker.
          worker = idle;
          const startProcessingTime = now();
          const queueWaitMs = startProcessingTime - data.addedToQueueTime;
          compositionQueueDurationMS.observe(queueWaitMs);
          compositionQueueWaitPeakMS.observe({}, queueWaitMs);

          compositionWorkersBusyLevel.inc();
          try {
            const { result, composition } = await worker.run(data.args);
            const finishedTime = now();
            compositionWorkerDurationMS.observe(
              { type: data.args.data.type, composition },
              finishedTime - startProcessingTime,
            );
            compositionTotalDurationMS.observe(
              { composition },
              finishedTime - data.addedToQueueTime,
            );
            data.result.resolve(result);
          } finally {
            compositionWorkersBusyLevel.dec();
          }
        } catch (error) {
          data.result.reject(error);
        }
        // The caller already has its result. If the task's worker is being replaced, the slot
        // stays taken until the old thread has exited and freed its memory, so the pod never runs
        // more than COMPOSITION_WORKER_COUNT threads, which its memory limit is sized for.
        await worker?.replacement;
      },
      // The size needs to be the same as the length of `this.workers`.
      // Otherwise a worker would process more than a single task at a time.
      config.count,
    );
  }

  private createWorker(index: number): WorkerInterface {
    this.logger.debug('Creating worker %s', index);
    const name = `composition-worker-${index}`;
    const worker = new Worker(this.workerScriptPath, {
      name,
      resourceLimits: {
        maxOldGenerationSizeMb: this.config.maxOldGenerationSizeMb,
      },
    });

    let workerState: {
      task: Task;
      args: WorkerRunArgs;
    } | null = null;
    let exited = false;
    let replaced = false;
    let replacement: Promise<void> | null = null;

    // The replacement is only created once this thread has exited: its memory is freed by then,
    // and the slot never holds two threads. Until then the slot has no idle worker, as this one is
    // marked replaced. Terminating takes milliseconds, even mid-composition.
    const recreate = (reason: Error) => {
      if (replaced) {
        return;
      }
      replaced = true;
      this.logger.debug('Re-Creating worker %s (reason=%s)', index, reason.message);
      const pending = workerState;
      workerState = null;
      replacement = worker
        .terminate()
        .catch(() => {})
        .then(() => {
          if (!this.closed) {
            this.workers[index] = this.createWorker(index);
          }
        })
        .catch(error => {
          this.logger.error('Re-Creating worker %s failed (error=%s)', index, String(error));
        });
      if (pending) {
        this.logger.debug('Cancel pending task %s', index);
        pending.task.reject(reason);
      }
    };

    // catch uncaught exception from worker thread. Worker thread gets terminated.
    worker.on('error', err => {
      const error =
        err instanceof Error
          ? err
          : typeof err === 'string'
            ? new Error(err)
            : new Error(JSON.stringify(err));
      this.logger.error('Worker error (error=%s)', error.message);
      if ('code' in error && error.code === WORKER_OUT_OF_MEMORY_ERROR_CODE && workerState) {
        compositionWorkerOutOfMemoryCounter.inc({
          type: workerState.args.data.type,
          memory: 'heap',
        });
      }
      Sentry.captureException(error, {
        extra: {
          requestId: workerState?.args.requestId ?? '',
          compositionType: workerState?.args.data.type,
        },
      });
      recreate(error);
    });

    worker.on('exit', code => {
      exited = true;
      if (replaced) {
        this.logger.debug('Worker stopped with exit code %s', String(code));
        return;
      }
      this.logger.error('Worker stopped with exit code %s', String(code));
      recreate(new Error(`Worker exited unexpectedly (code=${String(code)})`));
    });

    registerWorkerLogging(this.logger, worker, name);

    worker.on('message', (data: CompositionResultEvent | ErrorResultEvent) => {
      if (data.event === 'error') {
        const error = data.code && data.err instanceof Error ? data.err : null;
        if (error) {
          Object.assign(error, { code: data.code });
        }
        if (data.code === WASM_MEMORY_LIMIT_ERROR_CODE) {
          this.logger.error('Worker exceeded its WebAssembly memory limit');
          if (workerState) {
            compositionWorkerOutOfMemoryCounter.inc({
              type: workerState.args.data.type,
              memory: 'wasm',
            });
          }
          // The failed allocation trapped the WebAssembly instance, which keeps its memory (up to
          // the limit) until collected. A new thread returns it right away.
          recreate(error ?? new Error('Composition exceeded the WebAssembly memory limit'));
          return;
        }
        workerState?.task.reject(error ?? data.err);
      }

      if (data.event === 'compositionResult') {
        workerState?.task.resolve(data);
      }
    });

    const { logger: baseLogger, config } = this;

    function run(args: WorkerRunArgs) {
      if (exited || replaced) {
        // postMessage on an exited worker is silently dropped; fail fast instead of hanging.
        throw new Error(`Worker ${name} has exited; refusing to run task.`);
      }
      if (workerState) {
        throw new Error('Can not run task in worker that is not idle.');
      }
      const taskId = crypto.randomUUID();
      const logger = baseLogger.child({ taskId, reqId: args.requestId });
      const d = Promise.withResolvers<CompositionResultEvent>();

      let task: Task = {
        resolve: data => {
          args.abortSignal.removeEventListener('abort', onAbort);
          workerState = null;
          d.resolve(data);
        },
        reject: err => {
          // A handled composition error leaves the worker usable; keep it.
          args.abortSignal.removeEventListener('abort', onAbort);
          workerState = null;
          d.reject(err);
        },
      };
      workerState = {
        task,
        args,
      };

      function onAbort() {
        logger.error('Task aborted.');
        recreate(new Error('Task aborted'));
      }

      args.abortSignal.addEventListener('abort', onAbort);

      const time = process.hrtime();

      worker.postMessage({
        event: 'composition',
        id: taskId,
        data: args.data,
        taskId,
        requestId: args.requestId,
      } satisfies CompositionEvent);

      return d.promise
        .finally(() => {
          const endTime = process.hrtime(time);
          logger.debug('Time taken: %ds:%dms', endTime[0], endTime[1] / 1000000);
        })
        .then(result => {
          const federationComposition = result.ctx?.federationComposition;
          if (federationComposition) {
            compositionFederationDurationMS.observe(
              {
                path: federationComposition.path,
                contracts: String(federationComposition.hasContracts),
              },
              federationComposition.durationMs,
            );
          }
          const type = args.data.type;
          const composition: CompositionKind =
            type === 'federation' ? (federationComposition?.path ?? 'unknown') : type;
          const observeMemoryPeak = (
            memory: 'heap' | 'wasm',
            peakBytes: number,
            limitMb: number,
          ) => {
            const ratio = peakBytes / (limitMb * MB);
            compositionWorkerMemoryPeakRatio.observe({ type, memory }, ratio);
            compositionWorkerMemoryPeakBytes.observe({ memory, composition }, peakBytes);
            if (ratio >= COMPOSITION_MEMORY_NEAR_LIMIT_RATIO) {
              compositionWorkerMemoryNearLimitCounter.inc({ type, memory });
              logger.warn(
                'Composition worker memory peaked close to its limit. (memory=%s, percent=%d, peakBytes=%d)',
                memory,
                Math.round(ratio * 100),
                peakBytes,
              );
            }
            args.span?.setAttribute(`hive.composition.${memory}.percent`, Math.round(ratio * 100));
            return ratio;
          };

          let memoryPeakRatio: number | null = null;
          const { heapPeakBytes, wasmMemoryBytes } = result.ctx ?? {};
          if (heapPeakBytes) {
            memoryPeakRatio = observeMemoryPeak(
              'heap',
              heapPeakBytes,
              config.maxOldGenerationSizeMb,
            );
          }
          // Only the compositions that use native composition (and so WebAssembly memory).
          if (
            wasmMemoryBytes &&
            type === 'federation' &&
            result.ctx?.federationComposition?.path === 'native'
          ) {
            // The memory never shrinks, so this is the most the worker held. As workers above the
            // recycle ratio are replaced, a peak above it is this composition's.
            memoryPeakRatio = Math.max(
              memoryPeakRatio ?? 0,
              observeMemoryPeak('wasm', wasmMemoryBytes, config.maxWasmMemoryMb),
            );
          }
          if (result.ctx?.wasmTrapped) {
            // A Rust panic: the composition failed as an unexpected error, but the trapped
            // instance may stay in memory. A new thread frees it.
            recreate(new Error('WebAssembly instance trapped'));
          } else if (
            wasmMemoryBytes &&
            wasmMemoryBytes > config.maxWasmMemoryMb * MB * WASM_MEMORY_RECYCLE_RATIO
          ) {
            recreate(new Error('WebAssembly memory above the recycle threshold'));
          }
          return {
            result: { ...result.data, memoryPeakRatio } satisfies CompositionTaskResult,
            composition,
          };
        });
    }

    return {
      get isIdle() {
        return workerState === null && !exited && !replaced;
      },
      name,
      run,
      get replacement() {
        return replacement;
      },
      terminate: async () => {
        replaced = true;
        await worker.terminate();
      },
    };
  }

  /** Process a composition task in a worker (once the next worker is free). */
  process(args: WorkerRunArgs): Promise<CompositionTaskResult> {
    // Counted from here, as a task that gets a free worker right away leaves the queue at once.
    compositionQueuedLevel.inc();
    const result = Promise.withResolvers<CompositionTaskResult>();
    // Settles `result` itself, and only resolves once its slot is free again.
    void this.queue.push({
      args: { ...args, span: args.span ?? trace.getActiveSpan() },
      addedToQueueTime: now(),
      result,
    });
    return result.promise;
  }

  /** Terminate all workers. */
  async close(): Promise<void> {
    this.closed = true;
    await Promise.all(this.workers.map(worker => worker.terminate()));
    // A replacement in progress creates no worker once closed.
    await Promise.all(this.workers.map(worker => worker.replacement));
  }
}

function now() {
  return new Date().getTime();
}
