import { fork } from 'node:child_process';
import * as path from 'node:path';
import fastq from 'fastq';
import { trace, type Span } from '@hive/service-common';
import * as Sentry from '@sentry/node';
import { registerWorkerLogging, type Logger } from '../../api/src/modules/shared/providers/logger';
import type {
  CompositionEvent,
  CompositionResultEvent,
  ErrorResultEvent,
} from './composition-worker';
import { WORKER_OUT_OF_MEMORY_ERROR_CODE } from './lib/memory-limit';
import { readProcessRssBytes } from './lib/process-rss';
import {
  COMPOSITION_MEMORY_NEAR_LIMIT_RATIO,
  compositionFederationDurationMS,
  compositionQueuedLevel,
  compositionQueueDurationMS,
  compositionTotalDurationMS,
  compositionWorkerDurationMS,
  compositionWorkerMemoryNearLimitCounter,
  compositionWorkerMemoryPeakRatio,
  compositionWorkerOutOfMemoryCounter,
  compositionWorkersBusyLevel,
  compositionWorkersGauge,
} from './metrics';

/**
 * A worker whose RSS exceeds this share of its limit after a task is replaced. The allocator keeps
 * some of the memory a large composition freed, so without this every worker that once composed a
 * large graph would keep it.
 */
const RSS_RECYCLE_RATIO = 0.5;

/** How often the RSS of a busy worker is read. A worker can exceed its limit by what it allocates in between. */
const DEFAULT_RSS_POLL_INTERVAL_MS = 100;

/** V8 prints this before it aborts the process at its heap limit. */
const HEAP_OUT_OF_MEMORY_MESSAGE = 'JavaScript heap out of memory';

const MB = 1024 * 1024;

export type CompositionWorkerConfig = {
  /** The amount of parallel worker processes. */
  count: number;
  /** The JS heap limit of each worker (`--max-old-space-size`). */
  maxOldGenerationSizeMb: number;
  /**
   * The memory limit of each worker process, native composition included. A worker above it is
   * killed, failing its composition.
   */
  maxRssMb: number;
  rssPollIntervalMs?: number;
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
   * (`COMPOSITION_WORKER_MAX_OLD_GENERATION_SIZE_MB`) and the process's RSS
   * (`COMPOSITION_WORKER_MAX_RSS_MB`). `null` if the worker did not measure it.
   */
  memoryPeakRatio: number | null;
};

type WorkerInterface = {
  readonly isIdle: boolean;
  name: string;
  /** Run a task on the worker. */
  run: (args: WorkerRunArgs) => Promise<CompositionTaskResult>;
  /** Read the worker's RSS while it runs a task, and kill it above its limit. */
  checkMemory: () => Promise<void>;
  /** Kill the worker process. */
  terminate: () => Promise<void>;
};

type QueueData = {
  args: WorkerRunArgs;
  addedToQueueTime: number;
};

export class CompositionScheduler {
  private logger: Logger;
  private config: CompositionWorkerConfig;
  private workerScriptPath: string;
  /** List of all workers */
  private workers: Array<WorkerInterface>;

  private queue: fastq.queueAsPromised<QueueData, CompositionTaskResult>;
  private memoryWatchdog: NodeJS.Timeout;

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
    this.memoryWatchdog = setInterval(() => {
      for (const worker of workers) {
        void worker.checkMemory();
      }
    }, config.rssPollIntervalMs ?? DEFAULT_RSS_POLL_INTERVAL_MS);
    this.memoryWatchdog.unref();

    compositionWorkersGauge.set(config.count);

    this.queue = fastq.promise(
      async function queue(data) {
        compositionQueuedLevel.dec();
        // Let's not process aborted requests
        if (data.args.abortSignal.aborted) {
          throw data.args.abortSignal.reason;
        }
        const startProcessingTime = now();
        compositionQueueDurationMS.observe(startProcessingTime - data.addedToQueueTime);
        const worker = workers.find(worker => worker.isIdle);
        if (!worker) {
          throw new Error('No idle worker found.');
        }

        compositionWorkersBusyLevel.inc();
        try {
          const result = await worker.run(data.args);
          const finishedTime = now();
          compositionWorkerDurationMS.observe(
            { type: data.args.data.type },
            finishedTime - startProcessingTime,
          );
          compositionTotalDurationMS.observe(finishedTime - data.addedToQueueTime);
          return result;
        } finally {
          compositionWorkersBusyLevel.dec();
        }
      },
      // The size needs to be the same as the length of `this.workers`.
      // Otherwise a worker would process more than a single task at a time.
      config.count,
    );
  }

  private createWorker(index: number): WorkerInterface {
    this.logger.debug('Creating worker %s', index);
    const name = `composition-worker-${index}`;
    // A child process instead of a worker thread: native code cannot be interrupted, only the
    // process running it killed, and only a process has its own memory to measure.
    const worker = fork(this.workerScriptPath, [], {
      execArgv: [`--max-old-space-size=${this.config.maxOldGenerationSizeMb}`],
      // Structured clone, as postMessage: keeps errors, and large strings are cheaper than in JSON.
      serialization: 'advanced',
      stdio: ['ignore', 'inherit', 'pipe', 'ipc'],
    });

    let workerState: {
      task: Task;
      args: WorkerRunArgs;
      rssPeakBytes: number;
    } | null = null;
    let exited = false;
    let replaced = false;
    let checkingMemory = false;
    // Whether V8 reported a heap out of memory, to tell it from other crashes.
    let heapOutOfMemory = false;
    // Kept across chunks, as the message may be split between two.
    let stderrTail = '';
    const closedPromise = new Promise<void>(resolve => worker.once('close', () => resolve()));

    worker.stderr?.on('data', (chunk: Buffer) => {
      process.stderr.write(chunk);
      if (!heapOutOfMemory) {
        stderrTail = (stderrTail + chunk.toString()).slice(-1024);
        heapOutOfMemory = stderrTail.includes(HEAP_OUT_OF_MEMORY_MESSAGE);
      }
    });

    // Replace the slot first so the queue never sees a dead but idle worker.
    const recreate = (reason: Error) => {
      if (replaced) {
        return;
      }
      replaced = true;
      this.logger.debug('Re-Creating worker %s (reason=%s)', index, reason.message);
      this.workers[index] = this.createWorker(index);
      const pending = workerState;
      workerState = null;
      worker.kill('SIGKILL');
      if (pending) {
        this.logger.debug('Cancel pending task %s', index);
        pending.task.reject(reason);
      }
    };

    // The process could not be spawned, or a message not be sent.
    worker.on('error', error => {
      this.logger.error('Worker error (error=%s)', error.message);
      Sentry.captureException(error, {
        extra: {
          requestId: workerState?.args.requestId ?? '',
          compositionType: workerState?.args.data.type,
        },
      });
      recreate(error);
    });

    worker.once('exit', () => {
      exited = true;
    });

    // After 'exit', once stderr is read to its end: V8's heap message may arrive after the exit.
    worker.on('close', (code, signal) => {
      if (replaced) {
        this.logger.debug('Worker stopped (code=%s, signal=%s)', String(code), String(signal));
        return;
      }
      if (heapOutOfMemory) {
        this.logger.error(
          'Worker exceeded its heap limit (code=%s, signal=%s)',
          String(code),
          String(signal),
        );
        if (workerState) {
          compositionWorkerOutOfMemoryCounter.inc({
            type: workerState.args.data.type,
            memory: 'heap',
          });
        }
        recreate(
          Object.assign(new Error('Composition worker exceeded its heap limit'), {
            code: WORKER_OUT_OF_MEMORY_ERROR_CODE,
          }),
        );
        return;
      }
      this.logger.error(
        'Worker stopped unexpectedly (code=%s, signal=%s)',
        String(code),
        String(signal),
      );
      const error = new Error(
        `Worker exited unexpectedly (code=${String(code)}, signal=${String(signal)})`,
      );
      Sentry.captureException(error, {
        extra: {
          requestId: workerState?.args.requestId ?? '',
          compositionType: workerState?.args.data.type,
        },
      });
      recreate(error);
    });

    const rssLimitBytes = this.config.maxRssMb * MB;
    const checkMemory = async () => {
      if (!workerState || checkingMemory || exited || replaced || worker.pid === undefined) {
        return;
      }
      checkingMemory = true;
      try {
        const rssBytes = await readProcessRssBytes(worker.pid);
        const state = workerState;
        if (rssBytes === null || !state || replaced) {
          return;
        }
        state.rssPeakBytes = Math.max(state.rssPeakBytes, rssBytes);
        if (rssBytes > rssLimitBytes) {
          this.logger.error(
            'Worker exceeded its memory limit; killing it. (rssBytes=%d, limitBytes=%d)',
            rssBytes,
            rssLimitBytes,
          );
          compositionWorkerOutOfMemoryCounter.inc({ type: state.args.data.type, memory: 'rss' });
          recreate(
            Object.assign(new Error('Composition worker exceeded its memory limit'), {
              code: WORKER_OUT_OF_MEMORY_ERROR_CODE,
            }),
          );
        }
      } finally {
        checkingMemory = false;
      }
    };

    registerWorkerLogging(this.logger, worker, name);

    worker.on('message', (data: CompositionResultEvent | ErrorResultEvent | { event: 'log' }) => {
      if (data.event === 'error') {
        const error = data.code && data.err instanceof Error ? data.err : null;
        if (error) {
          Object.assign(error, { code: data.code });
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
        // A message to an exited worker is never answered; fail fast instead of hanging.
        throw new Error(`Worker ${name} has exited; refusing to run task.`);
      }
      if (workerState) {
        throw new Error('Can not run task in worker that is not idle.');
      }
      const taskId = crypto.randomUUID();
      const logger = baseLogger.child({ taskId, reqId: args.requestId });
      const d = Promise.withResolvers<CompositionResultEvent>();
      // The highest RSS the watchdog read while the worker composed.
      let rssPeakBytes = 0;

      let task: Task = {
        resolve: data => {
          args.abortSignal.removeEventListener('abort', onAbort);
          rssPeakBytes = workerState?.rssPeakBytes ?? 0;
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
        rssPeakBytes: 0,
      };

      function onAbort() {
        logger.error('Task aborted.');
        recreate(new Error('Task aborted'));
      }

      args.abortSignal.addEventListener('abort', onAbort);

      const time = process.hrtime();

      worker.send(
        {
          event: 'composition',
          id: taskId,
          data: args.data,
          taskId,
          requestId: args.requestId,
        } satisfies CompositionEvent,
        error => {
          if (error) {
            logger.error('Sending the task failed. (error=%s)', error.message);
            recreate(error);
          }
        },
      );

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
          const observeMemoryPeak = (
            memory: 'heap' | 'rss',
            peakBytes: number,
            limitMb: number,
          ) => {
            const ratio = peakBytes / (limitMb * MB);
            compositionWorkerMemoryPeakRatio.observe({ type, memory }, ratio);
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
          const { heapPeakBytes, rssBytes } = result.ctx ?? {};
          if (heapPeakBytes) {
            memoryPeakRatio = observeMemoryPeak(
              'heap',
              heapPeakBytes,
              config.maxOldGenerationSizeMb,
            );
          }
          if (rssBytes) {
            memoryPeakRatio = Math.max(
              memoryPeakRatio ?? 0,
              observeMemoryPeak('rss', Math.max(rssPeakBytes, rssBytes), config.maxRssMb),
            );
            if (rssBytes > config.maxRssMb * MB * RSS_RECYCLE_RATIO) {
              recreate(new Error('RSS above the recycle threshold'));
            }
          }
          return { ...result.data, memoryPeakRatio } satisfies CompositionTaskResult;
        });
    }

    return {
      get isIdle() {
        return workerState === null && !exited && !replaced;
      },
      name,
      run,
      checkMemory,
      terminate: () => {
        replaced = true;
        worker.kill('SIGKILL');
        return closedPromise;
      },
    };
  }

  /** Process a composition task in a worker (once the next worker is free). */
  process(args: WorkerRunArgs): Promise<CompositionTaskResult> {
    // Counted from here, as a task that gets a free worker right away leaves the queue at once.
    compositionQueuedLevel.inc();
    return this.queue.push({
      args: { ...args, span: args.span ?? trace.getActiveSpan() },
      addedToQueueTime: now(),
    });
  }

  /** Kill all workers. */
  async close(): Promise<void> {
    clearInterval(this.memoryWatchdog);
    await Promise.all(this.workers.map(worker => worker.terminate()));
  }
}

function now() {
  return new Date().getTime();
}
