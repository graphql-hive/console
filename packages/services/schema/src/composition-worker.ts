import * as crypto from 'node:crypto';
import type { MessagePort } from 'node:worker_threads';
// IMPORTANT: Must use "type" to avoid runtime dependency
import type { FastifyBaseLogger } from 'fastify';
import { GraphQLError } from 'graphql';
import type { Logger } from '@hive/api';
import { CompositionResponse } from './api';
import {
  createComposeFederation,
  type ComposeFederationArgs,
  type FederationCompositionDuration,
} from './composition/federation';
import { composeSingle, type ComposeSingleArgs } from './composition/single';
import { composeStitching, type ComposeStitchingArgs } from './composition/stitching';
import type { env } from './environment';
import { setWasmCompositionMemoryLimit, wasmCompositionMemoryBytes } from './lib/compose';
import { errorWithSource } from './lib/errors';
import { measureHeapPeak } from './lib/heap-peak';

export type ErrorResultEvent = {
  event: 'error';
  id: string;
  err: unknown;
  /** The `code` of `err`: postMessage drops the properties of an `Error` other than its message and stack. */
  code?: string;
  ctx?: WorkerMemoryContext;
};

type WorkerMemoryContext = {
  /** Peak used JS heap of the worker while processing the task, in bytes. */
  heapPeakBytes?: number;
  /**
   * Size of the worker's WebAssembly composition memory after the task, in bytes. It never shrinks,
   * so this is the most it has held since the worker started. Unset before the first native composition.
   */
  wasmMemoryBytes?: number;
};

export function createCompositionWorker(args: {
  baseLogger: Logger;
  port: MessagePort;
  env: typeof env;
}) {
  const baseLogger = args.baseLogger.child({
    source: 'CompositionWorker',
  });

  const decrypt = decryptFactory(args.env.encryptionSecret);
  setWasmCompositionMemoryLimit(args.env.compositionWorker.wasmMemoryLimitMb * 1024 * 1024);

  process.on('unhandledRejection', function (err) {
    console.error('unhandledRejection', err);
    throw err;
  });

  args.port.on('message', async (message: CompositionEvent) => {
    // The worker processes one task at a time, so the peak is this task's.
    const stopMeasuringHeapPeak = measureHeapPeak();
    const logger = baseLogger.child({
      taskId: message.taskId,
      reqId: message.requestId,
      messageId: message.id,
      event: message.event,
    });

    logger.debug('processing message');
    const postResult = (result: CompositionResultEvent | ErrorResultEvent) => {
      result.ctx = {
        ...result.ctx,
        heapPeakBytes: stopMeasuringHeapPeak(),
        // Not after an error: the instance that hit its memory limit was dropped, and reading the
        // size would load a new one.
        wasmMemoryBytes:
          result.event === 'compositionResult'
            ? (wasmCompositionMemoryBytes() ?? undefined)
            : undefined,
      };
      args.port.postMessage(result);
    };

    try {
      if (message.event === 'composition') {
        if (message.data.type === 'federation') {
          let compositionDuration: FederationCompositionDuration | undefined;
          const composeFederation = createComposeFederation({
            decrypt,
            logger: logger as FastifyBaseLogger,
            requestTimeoutMs: args.env.timings.schemaExternalCompositionTimeout,
            transformToPublicSdl: args.env.transformExternalSupergraphToPublicSdl,
            requestId: message.requestId,
            onCompositionDuration(duration) {
              compositionDuration = duration;
            },
          });
          const composed = await composeFederation(message.data.args);

          postResult({
            event: 'compositionResult',
            id: message.id,
            data: {
              type: message.data.type,
              result: {
                errors: composed.result.errors ?? [],
                sdl: composed.result.sdl ?? null,
                supergraph: composed.result.supergraph ?? null,
                includesNetworkError: composed.result.includesNetworkError === true,
                contracts:
                  composed.result.contracts?.map(contract => ({
                    id: contract.id,
                    errors: 'errors' in contract.result.result ? contract.result.result.errors : [],
                    sdl: contract.result.result.sdl ?? null,
                    supergraph: contract.result.result.supergraph ?? null,
                  })) ?? null,
                tags: composed.result.tags ?? null,
                schemaMetadata: composed.result.schemaMetadata ?? null,
                metadataAttributes: composed.result.metadataAttributes ?? null,
                includesException: composed.result.includesException === true,
              },
            },
            ctx: compositionDuration ? { federationComposition: compositionDuration } : undefined,
          } satisfies CompositionResultEvent);
          return;
        }

        if (message.data.type === 'single') {
          const result = await composeSingle(message.data.args);
          postResult({
            event: 'compositionResult',
            id: message.id,
            data: {
              type: message.data.type,
              result,
            },
          } satisfies CompositionResultEvent);
          return;
        }

        if (message.data.type === 'stitching') {
          const result = await composeStitching(message.data.args);
          postResult({
            event: 'compositionResult',
            id: message.id,
            data: {
              type: message.data.type,
              result,
            },
          } satisfies CompositionResultEvent);
          return;
        }
        assertAllCasesExhausted(message.data);
        return;
      }
      assertAllCasesExhausted(message.event);
    } catch (err: unknown) {
      if (err instanceof GraphQLError) {
        postResult({
          event: 'compositionResult',
          id: message.id,
          data: {
            type: message.data.type,
            result: {
              errors: [errorWithSource('graphql')(err)],
              sdl: null,
              supergraph: null,
              contracts: null,
              tags: null,
              schemaMetadata: null,
              metadataAttributes: null,
            },
          },
        } satisfies CompositionResultEvent);
        return;
      }
      logger.error(
        'unexpected error while processing message in worker (messageId=%s, error=%s)',
        message.id,
        err instanceof Error ? (err.stack ?? err.message) : String(err),
      );
      postResult({
        event: 'error',
        id: message.id,
        err,
        code:
          err instanceof Error && 'code' in err && typeof err.code === 'string'
            ? err.code
            : undefined,
      });
    }
  });

  process.on('exit', function (code) {
    console.log('exit', code);
  });
}

export type CompositionEvent = {
  id: string;
  event: 'composition';
  requestId: string;
  taskId: string;
  data:
    | {
        type: 'federation';
        args: ComposeFederationArgs;
      }
    | {
        type: 'single';
        args: ComposeSingleArgs;
      }
    | {
        type: 'stitching';
        args: ComposeStitchingArgs;
      };
};

export type CompositionResultEvent = {
  id: string;
  event: 'compositionResult';
  data: {
    type: 'federation' | 'single' | 'stitching';
    result: CompositionResponse & {
      includesException?: boolean;
    };
  };
  ctx?: WorkerMemoryContext & {
    /** Time spent in the federation composition calls. Only set for federation compositions that ran. */
    federationComposition?: FederationCompositionDuration;
  };
};

function decryptFactory(encryptionSecret: string) {
  const ENCRYPTION_SECRET = crypto.createHash('md5').update(encryptionSecret).digest('hex');

  const ALG = 'aes256';
  const IN_ENC = 'utf8';
  const OUT_ENC = 'hex';

  const secretBuffer = Buffer.from(ENCRYPTION_SECRET, 'latin1');

  return function decrypt(text: string) {
    const components = text.split(':');
    const iv = Buffer.from(components.shift() || '', OUT_ENC);
    const decipher = crypto.createDecipheriv(ALG, secretBuffer, iv);

    return decipher.update(components.join(':'), OUT_ENC, IN_ENC) + decipher.final(IN_ENC);
  };
}

function assertAllCasesExhausted(value: never) {
  throw new Error(`Not all cases are exhaused. Value '${value}'.`);
}
