import type { FastifyRequest } from 'fastify';
import { z } from 'zod';
import { handleTRPCError } from '@hive/service-common';
import type { inferRouterInputs } from '@trpc/server';
import { initTRPC } from '@trpc/server';
import type { Cache } from './cache';
import type { CompositionScheduler } from './composition-scheduler';
import type { CompositionEvent } from './composition-worker';
import { type ComposeFederationArgs } from './composition/federation';
import type { CompositionErrorType } from './composition/shared';
import { ComposeSingleArgs } from './composition/single';
import { ComposeStitchingArgs } from './composition/stitching';
import { composeAndValidateCounter } from './metrics';
import type { Metadata } from './types';

export type { CompositionFailureError, CompositionErrorSource } from './lib/errors';

export interface Context {
  req: FastifyRequest;
  cache: Cache;
  broker: {
    endpoint: string;
    signature: string;
  } | null;
  compositionScheduler: CompositionScheduler;
}

const t = initTRPC.context<Context>().create();

const procedure = t.procedure.use(handleTRPCError);

const ExternalValidationModel = z
  .object({
    endpoint: z.url().min(1),
    encryptedSecret: z.string().min(1),
  })
  .nullable();

const ContractsInputModel = z.array(
  z.object({
    id: z.string(),
    filter: z.object({
      include: z.array(z.string()).nullable(),
      exclude: z.array(z.string()).nullable(),
      removeUnreachableTypesFromPublicApiSchema: z.boolean(),
    }),
  }),
);

export type ContractsInputType = z.TypeOf<typeof ContractsInputModel>;

export const schemaBuilderApiRouter = t.router({
  composeAndValidate: procedure
    .input(
      z.discriminatedUnion('type', [
        z.object({
          type: z.literal('single'),
          schemas: z.array(
            z.object({
              raw: z.string().min(1),
              source: z.string().min(1),
            }),
          ),
        }),
        z.object({
          type: z.literal('federation'),
          schemas: z.array(
            z
              .object({
                raw: z.string().min(1),
                source: z.string().min(1),
                url: z.string().nullish(),
              })
              .required(),
          ),
          external: ExternalValidationModel,
          native: z.boolean().optional(),
          contracts: ContractsInputModel.nullable().optional(),
        }),
        z.object({
          type: z.literal('stitching'),
          schemas: z.array(
            z.object({
              raw: z.string().min(1),
              source: z.string().min(1),
              url: z.string().nullish(),
            }),
          ),
        }),
      ]),
    )
    .mutation(async ({ ctx, input }): Promise<CompositionResponse> => {
      composeAndValidateCounter.inc({ type: input.type });

      let heapPeakRatio: number | null = null;
      /** Runs the composition in a worker. Only invoked on a cache miss. */
      const composeInWorker = async (data: CompositionEvent['data'], abortSignal: AbortSignal) => {
        const result = await ctx.compositionScheduler.process({
          data,
          abortSignal,
          requestId: ctx.req.id,
        });
        heapPeakRatio = result.heapPeakRatio;
        return result.result;
      };
      /**
       * Adds the heap peak to the response of the request that ran the composition, so a cache hit
       * does not report the composition's memory usage again. The cached response stays without it.
       */
      const withHeapPeakRatio = (response: CompositionResponse): CompositionResponse =>
        heapPeakRatio === null ? response : { ...response, heapPeakRatio };

      try {
        if (input.type === 'federation') {
          return withHeapPeakRatio(
            await ctx.cache.reuse(
              'federation',
              (args: ComposeFederationArgs, abortSignal) =>
                composeInWorker({ type: 'federation', args }, abortSignal),
              result =>
                result.includesNetworkError === true || result.includesException === true
                  ? 'short'
                  : 'long',
            )({
              schemas: input.schemas,
              external:
                'external' in input && input.external
                  ? {
                      ...input.external,
                      broker: ctx.broker,
                    }
                  : null,
              native: 'native' in input && input.native ? true : false,
              contracts: 'contracts' in input && input.contracts ? input.contracts : undefined,
            }),
          );
        }

        if (input.type === 'stitching') {
          return withHeapPeakRatio(
            await ctx.cache.reuse('stitching', (args: ComposeStitchingArgs, abortSignal) =>
              composeInWorker({ type: 'stitching', args }, abortSignal),
            )({ schemas: input.schemas }),
          );
        }

        if (input.type === 'single') {
          return withHeapPeakRatio(
            await ctx.cache.reuse('single', (args: ComposeSingleArgs, abortSignal) =>
              composeInWorker({ type: 'single', args }, abortSignal),
            )({ schemas: input.schemas }),
          );
        }

        assertAllCasesExhausted(input);
      } catch (error) {
        if (
          error instanceof Error &&
          'code' in error &&
          error.code === 'ERR_WORKER_OUT_OF_MEMORY'
        ) {
          ctx.req.log.error('Composition memory limit exceeded. (error=%o)', error);

          return {
            errors: [
              {
                message:
                  'Composition exceeded resource limits. Please contact the Hive Console Team.',
                source: 'composition',
                code: 'ERR_WORKER_OUT_OF_MEMORY',
              },
            ],
            sdl: null,
            supergraph: null,
            includesNetworkError: false,
            includesException: true,
            contracts: null,
            tags: null,
            schemaMetadata: null,
            metadataAttributes: null,
          } satisfies CompositionResponse;
        }

        // Treat timeouts caused by external composition as "expected errors"
        if (ctx.cache.isTimeoutError(error)) {
          ctx.req.log.error('Composition timed out. (error=%s)', error);
          return {
            errors: [
              {
                message: 'The composition timed out. Please try again later.',
                source: 'composition',
              },
            ],
            sdl: null,
            supergraph: null,
            includesNetworkError: false,
            includesException: true,
            contracts: null,
            tags: null,
            schemaMetadata: null,
            metadataAttributes: null,
          } satisfies CompositionResponse;
        }

        ctx.req.log.error({ err: error }, 'Unexpected composition error.');
        throw error;
      }

      throw new Error('tRCP and TypeScript for the win.');
    }),
});

export type SchemaBuilderApi = typeof schemaBuilderApiRouter;
export type SchemaBuilderApiInput = inferRouterInputs<SchemaBuilderApi>;

function assertAllCasesExhausted(value: never) {
  throw new Error(`Not all cases are exhaused. Value '${value}'.`);
}

export type CompositionResponse = {
  errors: Array<CompositionErrorType>;
  sdl: null | string;
  supergraph: null | string;
  contracts: Array<{
    id: string;
    errors: Array<CompositionErrorType>;
    sdl: string | null;
    supergraph: string | null;
  }> | null;
  schemaMetadata: Record<string, Metadata[]> | null;
  metadataAttributes: Record<string, string[]> | null;
  tags: Array<string> | null;
  includesNetworkError?: boolean;
  includesException?: boolean;
  /**
   * Peak used JS heap of the composition worker relative to its heap limit
   * (`COMPOSITION_WORKER_MAX_OLD_GENERATION_SIZE_MB`). Only set on the response of the request that
   * ran the composition, not on cache hits.
   */
  heapPeakRatio?: number;
};
