import { CONTEXT, Inject, Injectable, Scope } from 'graphql-modules';
import { abortSignalAny } from '@graphql-hive/signal';
import type { ContractsInputType, SchemaBuilderApi } from '@hive/schema';
import { errorSourceLink, trace, traceFn } from '@hive/service-common';
import * as Sentry from '@sentry/node';
import { createTRPCProxyClient, httpLink } from '@trpc/client';
import {
  ProjectType,
  type ComposeAndValidateResult,
  type CompositionSchemaInput,
  type Project,
} from '../../../../shared/entities';
import { Logger } from '../../../shared/providers/logger';
import { ArtifactStorageWriter } from '../artifact-storage-writer';
import type { SchemaServiceConfig } from './tokens';
import { SCHEMA_SERVICE_CONFIG } from './tokens';

type ExternalCompositionConfig = {
  endpoint: string;
  encryptedSecret: string;
} | null;

// Same as COMPOSITION_MEMORY_NEAR_LIMIT_RATIO in packages/services/schema/src/metrics.ts
const COMPOSITION_MEMORY_NEAR_LIMIT_RATIO = 0.8;
// Same as packages/services/schema/src/lib/memory-limit.ts
const MEMORY_LIMIT_ERROR_CODES = new Set(['ERR_WORKER_OUT_OF_MEMORY', 'ERR_WASM_MEMORY_LIMIT']);

function compositionMethod(
  compositionType: 'federation' | 'single' | 'stitching',
  config: { native: boolean; external: Project['externalComposition'] },
) {
  if (compositionType !== 'federation') {
    return 'none';
  }
  return config.native ? 'native' : config.external.enabled ? 'external' : 'v1';
}

export type CompositionTarget = {
  organizationId: string;
  projectId: string;
  /** `null` for compositions that are not for a target, e.g. testing a project's settings. */
  targetId: string | null;
};

@Injectable({
  scope: Scope.Operation,
})
/**
 * Orchestrate composition calls to the schema service.
 */
export class CompositionOrchestrator {
  private logger: Logger;
  private schemaService;
  private incomingRequestAbortSignal: AbortSignal;
  private requestId: string;

  static projectTypeToOrchestratorType(
    projectType: ProjectType,
  ): 'federation' | 'stitching' | 'single' {
    switch (projectType) {
      case ProjectType.FEDERATION:
        return 'federation';
      case ProjectType.STITCHING:
        return 'stitching';
      case ProjectType.SINGLE:
        return 'single';
    }
  }

  constructor(
    logger: Logger,
    private artifactStorageWriter: ArtifactStorageWriter,
    @Inject(SCHEMA_SERVICE_CONFIG) serviceConfig: SchemaServiceConfig,
    @Inject(CONTEXT) context: GraphQLModules.ModuleContext,
  ) {
    this.logger = logger.child({ service: 'FederationOrchestrator' });
    this.schemaService = createTRPCProxyClient<SchemaBuilderApi>({
      links: [
        errorSourceLink('schema-service'),
        httpLink({
          url: `${serviceConfig.endpoint}/trpc`,
          fetch,
          headers: {
            'x-request-id': context.requestId,
          },
        }),
      ],
    });
    this.incomingRequestAbortSignal = context.request.signal;
    this.requestId = context.requestId;
  }

  private createConfig(config: Project['externalComposition']): ExternalCompositionConfig {
    if (config && config.enabled) {
      if (!config.endpoint) {
        throw new Error('External composition error: endpoint is missing');
      }

      if (!config.encryptedSecret) {
        throw new Error('External composition error: encryptedSecret is missing');
      }

      return {
        endpoint: config.endpoint,
        encryptedSecret: config.encryptedSecret,
      };
    }

    return null;
  }

  @traceFn('CompositionOrchestrator.composeAndValidate', {
    initAttributes: (ttype, schemas, config) => ({
      'hive.composition.type': ttype,
      'hive.composition.schema.count': schemas.length,
      'hive.composition.external': config.external.enabled,
      'hive.composition.native': config.native,
    }),
    resultAttributes: result => ({
      'hive.composition.error.count': result.errors.length,
      'hive.composition.tags.count': result.tags?.length ?? 0,
      'hive.composition.contracts.count': result.contracts?.length ?? 0,
    }),
  })
  /**
   * Compose and validate schemas via the schema service.
   * - Requests time out after 60 seconds and result in a human readable error response
   * - In case the incoming request is canceled, the call to the schema service is aborted
   */
  async composeAndValidate(
    compositionType: 'federation' | 'single' | 'stitching',
    schemas: CompositionSchemaInput[],
    config: {
      /** Whether external composition should be used (only Federation) */
      external: Project['externalComposition'];
      /** Whether native composition should be used (only Federation) */
      native: boolean;
      /** Specified contracts (only Federation) */
      contracts: ContractsInputType | null;
      /** What the composition is for, reported to Sentry if the composition runs out of memory. */
      target: CompositionTarget;
    },
  ) {
    this.logger.debug(
      'Composing and validating schemas (type=%s, method=%s)',
      compositionType,
      compositionMethod(compositionType, config),
    );

    // Deadlock guard for a hanging schema service. The schema service enforces the composition
    // budget itself (SCHEMA_COMPOSITION_TIMEOUT_MS, 60s by default) and answers with a structured
    // error, so this must not be lower than that value.
    const timeoutAbortSignal = AbortSignal.timeout(60_000);

    const onTimeout = () => {
      this.logger.debug('Composition HTTP request aborted due to timeout of 60 seconds.');
    };
    timeoutAbortSignal.addEventListener('abort', onTimeout);

    const onIncomingRequestAbort = () => {
      this.logger.debug('Composition HTTP request aborted due to incoming request being canceled.');
    };
    this.incomingRequestAbortSignal.addEventListener('abort', onIncomingRequestAbort);

    try {
      const { memoryPeakRatio, ...result } = await this.schemaService.composeAndValidate.mutate(
        {
          type: compositionType,
          schemas: schemas.map(s => ({
            raw: s.raw,
            source: s.source,
            url: s.url ?? null,
          })),
          external: this.createConfig(config.external),
          native: config.native,
          contracts: config.contracts,
        },
        {
          // We want to abort composition if the request that does the composition is aborted
          // We also limit the maximum time allowed for composition requests to 60 seconds to avoid
          // a potential dead-lock.
          //
          // Note: We are using `abortSignalAny` over `AbortSignal.any` because of leak issues.
          // @source https://github.com/nodejs/node/issues/57584
          signal: abortSignalAny([this.incomingRequestAbortSignal, timeoutAbortSignal]),
        },
      );

      const memoryLimitError = result.errors.find(
        error => error.code !== undefined && MEMORY_LIMIT_ERROR_CODES.has(error.code),
      );
      if (memoryLimitError?.code) {
        await this.reportMemoryLimit(
          { kind: 'exceeded', code: memoryLimitError.code },
          compositionType,
          schemas,
          config,
        );
      } else if (
        memoryPeakRatio !== undefined &&
        memoryPeakRatio >= COMPOSITION_MEMORY_NEAR_LIMIT_RATIO
      ) {
        await this.reportMemoryLimit(
          { kind: 'near', memoryPeakRatio },
          compositionType,
          schemas,
          config,
        );
      }

      return result;
    } catch (err) {
      // In case of a timeout error we return something the user can process
      if (timeoutAbortSignal.reason) {
        return {
          contracts: null,
          metadataAttributes: null,
          schemaMetadata: null,
          sdl: null,
          supergraph: null,
          tags: null,
          includesNetworkError: true,
          includesException: false,
          errors: [
            {
              message: 'The schema composition timed out. Please try again.',
              source: 'composition',
            },
          ],
        } satisfies ComposeAndValidateResult;
      }

      throw err;
    } finally {
      timeoutAbortSignal.removeEventListener('abort', onTimeout);
      this.incomingRequestAbortSignal.removeEventListener('abort', onIncomingRequestAbort);
    }
  }

  /**
   * Reports a composition that ran out of memory, or came close to it, to Sentry, so we can react
   * before the user reaches out. The subgraphs are written to S3 to reproduce it.
   *
   * - `exceeded`: the composition failed for the user with "Composition exceeded resource limits".
   *   All of them are grouped into a single issue.
   * - `near`: the composition succeeded, but its worker memory peaked close to the limit. Grouped
   *   into one issue per target, as a large target composes on every check and publish.
   */
  private async reportMemoryLimit(
    report: { kind: 'exceeded'; code: string } | { kind: 'near'; memoryPeakRatio: number },
    compositionType: 'federation' | 'single' | 'stitching',
    schemas: CompositionSchemaInput[],
    config: {
      external: Project['externalComposition'];
      native: boolean;
      contracts: ContractsInputType | null;
      target: CompositionTarget;
    },
  ) {
    let debugArtifact: { id: string; url: string } | null = null;
    try {
      debugArtifact = await this.artifactStorageWriter.writeSDLForDebugPurposes(
        schemas.map(s => ({ sdl: s.raw, name: s.source })),
      );
      trace
        .getActiveSpan()
        ?.setAttribute(`hive.composition.subgraphs.${debugArtifact.id}`, debugArtifact.url);
    } catch (error) {
      // The report matters more than the artifact: report without it.
      this.logger.error('Failed to write the debug artifact of a composition. (error=%s)', error);
    }

    const sdlSizes = schemas.map(s => ({ name: s.source, bytes: Buffer.byteLength(s.raw) }));
    const largest = sdlSizes.reduce<(typeof sdlSizes)[number] | null>(
      (max, s) => (max === null || s.bytes > max.bytes ? s : max),
      null,
    );

    const event =
      report.kind === 'exceeded'
        ? {
            message: 'Composition exceeded the memory limit of the schema service',
            level: 'error' as const,
            fingerprint: ['composition-out-of-memory'],
          }
        : {
            message: 'Composition is close to the memory limit of the schema service',
            level: 'warning' as const,
            fingerprint: [
              'composition-near-memory-limit',
              config.target.targetId ?? config.target.projectId,
            ],
          };

    Sentry.captureMessage(event.message, {
      level: event.level,
      fingerprint: event.fingerprint,
      tags: {
        request_id: this.requestId,
        organization_id: config.target.organizationId,
        project_id: config.target.projectId,
        target_id: config.target.targetId ?? undefined,
        composition_type: compositionType,
        composition_method: compositionMethod(compositionType, config),
        error_code: report.kind === 'exceeded' ? report.code : undefined,
      },
      contexts: {
        composition: {
          subgraphs: schemas.length,
          contracts: config.contracts?.length ?? 0,
          totalSdlBytes: sdlSizes.reduce((sum, s) => sum + s.bytes, 0),
          largestSubgraph: largest?.name,
          largestSubgraphSdlBytes: largest?.bytes,
          debugArtifactId: debugArtifact?.id,
          debugArtifactUrl: debugArtifact?.url,
          memoryPeakPercent:
            report.kind === 'near' ? Math.round(report.memoryPeakRatio * 100) : undefined,
        },
      },
    });
  }
}
