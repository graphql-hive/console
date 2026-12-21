import {
  Kind,
  visit,
  type ConstDirectiveNode,
  type DocumentNode,
  type FieldDefinitionNode,
  type NameNode,
} from 'graphql';
import type { ServiceLogger } from '@hive/service-common';
import {
  addInaccessibleToUnreachableTypes,
  applyTagFilterOnSubgraphs,
  extractLinkImplementations,
} from '@theguild/federation-composition';
import type { ContractsInputType } from '../api';
import {
  composeExternalFederation,
  composeFederationV1,
  composeFederationV2,
  ComposerMethodResult,
  SubgraphInput,
} from '../lib/compose';
import {
  createTagDirectiveNameExtractionStrategy,
  extractTagsFromDocument,
} from '../lib/federation-tag-extraction';
import { extractMetadata, mergeMetadata } from '../lib/metadata-extraction';
import { SetMap } from '../lib/setmap';
import { Subgraph } from '../lib/subgraph';
import type { ComposeAndValidateInput, ExternalComposition } from '../types';
import {
  CompositionResult,
  ContractResultFailure,
  ContractResultSuccess,
  ContractResultType,
} from './shared';

/** The identity of the hive spec, which defines `@meta`. */
const HIVE_SPEC_URL = 'https://specs.graphql-hive.com/hive';

function extractTagsFromSupergraph(supergraphDocumentNode: DocumentNode): Array<string> {
  const { resolveImportName } = extractLinkImplementations(supergraphDocumentNode);
  const tagDirectiveName = resolveImportName('https://specs.apollo.dev/tag', '@tag');
  return extractTagsFromDocument(
    supergraphDocumentNode,
    createTagDirectiveNameExtractionStrategy(tagDirectiveName),
  );
}

/**
 * Copies the `@meta` of the schema, and of each object and interface type, to its fields, if the
 * subgraph links the hive spec. This is similar to how federation's compose copies `join__`
 * directives to fields based on the subgraph that the field is a part of.
 */
function applyMetaToFields(subgraph: Subgraph, logger: ServiceLogger | undefined) {
  logger?.debug(`Extracting link implementations from subgraph (name=%s)`, subgraph.name);
  const { matchesImplementation, resolveImportName } = extractLinkImplementations(
    subgraph.typeDefs,
  );
  if (matchesImplementation(HIVE_SPEC_URL, 'v1.0')) {
    logger?.debug(`Found hive link in subgraph. Applying link logic. (name=%s)`, subgraph.name);
    const metaDirectiveName = resolveImportName(HIVE_SPEC_URL, '@meta');
    const applyMetaToField = (
      fieldNode: FieldDefinitionNode,
      metaDirectives: ConstDirectiveNode[],
    ) => {
      return {
        ...fieldNode,
        directives: [
          ...(fieldNode.directives ?? []),
          ...metaDirectives.map(d => ({ ...d, loc: undefined })),
        ],
      };
    };

    const schemaNodes = subgraph.typeDefs.definitions.filter(
      d => d.kind === Kind.SCHEMA_DEFINITION || d.kind === Kind.SCHEMA_EXTENSION,
    );
    const schemaMetaDirectives = schemaNodes
      .flatMap(node => node.directives?.filter(d => d.name.value === metaDirectiveName))
      .filter(d => d !== undefined);
    const interfaceAndObjectHandler = (node: {
      readonly fields?: ReadonlyArray<FieldDefinitionNode> | undefined;
      readonly directives?: ReadonlyArray<ConstDirectiveNode> | undefined;
      readonly name: NameNode;
    }) => {
      // apply type/interface metadata to fields
      const objectMetaDirectives = node.directives
        ?.filter(d => d.name.value === metaDirectiveName)
        .filter(d => d !== undefined);
      if (objectMetaDirectives?.length) {
        return {
          ...node,
          fields: node.fields?.map(f => applyMetaToField(f, objectMetaDirectives)),
        };
      }
      return node;
    };
    subgraph.typeDefs = visit(subgraph.typeDefs, {
      FieldDefinition: field => {
        return applyMetaToField(field, schemaMetaDirectives);
      },
      ObjectTypeDefinition: interfaceAndObjectHandler,
      InterfaceTypeDefinition: interfaceAndObjectHandler,
    });
  }
}

export type ComposeFederationDeps = {
  logger?: ServiceLogger;
  decrypt: (value: string) => string;
  requestTimeoutMs: number;
  transformToPublicSdl?: boolean;
  /** Forwarded to the external composition service. Kept out of the args, as they are the cache key. */
  requestId: string;
  /** Called with the time spent composing the supergraph and its contracts. */
  onCompositionDuration?: (duration: FederationCompositionDuration) => void;
};

export type FederationCompositionPath = 'native' | 'v1' | 'external';

export type FederationCompositionDuration = {
  path: FederationCompositionPath;
  hasContracts: boolean;
  /**
   * Wall time of the composition calls for the supergraph and its contracts.
   * Excludes SDL parsing, metadata and tag extraction.
   */
  durationMs: number;
};

export type ComposeFederationArgs = {
  schemas: ComposeAndValidateInput;
  external: ExternalComposition;
  native: boolean;
  contracts: ContractsInputType | undefined;
};

export const createComposeFederation = (deps: ComposeFederationDeps) =>
  async function composeFederation(args: ComposeFederationArgs): Promise<CompositionResult> {
    const subgraphs = args.schemas.map(schema => {
      deps.logger?.debug(`Minifying subgraph schema SDL (name=%s)`, schema.source);
      const subgraph = new Subgraph(
        schema.source,
        'url' in schema && typeof schema.url === 'string' ? schema.url : undefined,
        schema.raw,
      );
      // `@meta` is opt-in: only a subgraph that references the hive spec can link it, so the
      // others skip the link extraction, the `@meta` propagation and the metadata extraction,
      // and are not parsed for them.
      const referencesHiveSpec = schema.raw.includes(HIVE_SPEC_URL);
      if (referencesHiveSpec) {
        applyMetaToFields(subgraph, deps.logger);
      }

      return { subgraph, referencesHiveSpec };
    });

    // Shared by the main composition and every contract composition of this run.
    const deadline = Date.now() + deps.requestTimeoutMs;

    const contracts = args.contracts ?? [];

    let composed: ComposerMethodResult;
    /** Composes the contracts. Only invoked if the main composition succeeded. */
    let composeContracts: () => Promise<Array<ComposerMethodResult>>;

    const path: FederationCompositionPath = args.native
      ? 'native'
      : args.external
        ? 'external'
        : 'v1';
    let compositionDurationMs = 0;
    /** Runs a composition call and adds its wall time to `compositionDurationMs`. */
    async function timed<T>(fn: () => Promise<T>): Promise<T> {
      const start = performance.now();
      try {
        return await fn();
      } finally {
        compositionDurationMs += performance.now() - start;
      }
    }
    const reportCompositionDuration = () =>
      deps.onCompositionDuration?.({
        path,
        hasContracts: contracts.length > 0,
        durationMs: compositionDurationMs,
      });

    if (args.native) {
      const schemaContracts = contracts.map(contract => ({
        filter: {
          include: new Set(contract.filter.include),
          exclude: new Set(contract.filter.exclude),
        },
        removeUnreachableTypes: contract.filter.removeUnreachableTypesFromPublicApiSchema,
      }));
      deps.logger?.debug(
        'Using built-in Federation v2 composition service (schemas=%s)',
        args.schemas.length,
      );
      // Read outside of the timing: a subgraph whose AST was changed is printed here.
      const sdlSubgraphs = subgraphs.map(({ subgraph }) => ({
        name: subgraph.name,
        url: subgraph.url,
        sdl: subgraph.sdl,
      }));

      const native = await timed(() =>
        composeFederationV2(sdlSubgraphs, schemaContracts, deps.logger),
      );
      composed = native.supergraph;
      composeContracts = () => Promise.resolve(native.contracts);
    } else {
      let compose: (subgraphs: Array<SubgraphInput>) => Promise<ComposerMethodResult>;
      if (args.external) {
        const { external } = args;
        compose = subgraphs =>
          composeExternalFederation({
            decrypt: deps.decrypt,
            external,
            logger: deps.logger,
            requestId: deps.requestId,
            subgraphs,
            deadline,
            transformToPublicSdl: deps.transformToPublicSdl,
          });
      } else {
        deps.logger?.debug(
          'Using built-in Federation v1 composition service (schemas=%s)',
          args.schemas.length,
        );
        compose = subgraphs => Promise.resolve(composeFederationV1(subgraphs, deps.logger));
      }

      // These paths compose ASTs. Plain objects, as `applyTagFilterOnSubgraphs` spreads them.
      const astSubgraphs = subgraphs.map(({ subgraph }) => ({
        name: subgraph.name,
        url: subgraph.url,
        typeDefs: subgraph.typeDefs,
      }));
      composed = await timed(() => compose(astSubgraphs));
      composeContracts = () =>
        Promise.all(
          contracts.map(async contract => {
            // apply contracts to replace tags with inaccessible directives
            const filteredSubgraphs = applyTagFilterOnSubgraphs(astSubgraphs, {
              include: new Set(contract.filter.include),
              exclude: new Set(contract.filter.exclude),
            });

            // attempt to compose the contract filtered subgraph
            const compositionResult = await compose(filteredSubgraphs);

            if (
              contract.filter.removeUnreachableTypesFromPublicApiSchema !== true ||
              compositionResult.type !== 'success'
            ) {
              return compositionResult;
            }

            // Remove unreachable types from public API schema
            const { resolveImportName } = extractLinkImplementations(
              compositionResult.result.supergraphDocumentNode,
            );
            const result = addInaccessibleToUnreachableTypes(resolveImportName, {
              supergraphDocumentNode: compositionResult.result.supergraphDocumentNode,
              publicDocumentNode: compositionResult.result.sdlDocumentNode,
            });

            return {
              type: 'success',
              result: {
                supergraph: result.supergraphSdl,
                supergraphDocumentNode: result.supergraphDocumentNode,
                sdl: result.publicSdl,
                sdlDocumentNode: result.publicDocumentNode,
              },
            } satisfies ComposerMethodResult;
          }),
        );
    }

    let result: CompositionResult;

    {
      if (composed.type === 'success') {
        // merge all metadata from every subgraph by coordinate
        const subgraphsMetadata = subgraphs
          .filter(({ referencesHiveSpec }) => referencesHiveSpec)
          .map(({ subgraph }) => extractMetadata(subgraph.typeDefs, subgraph.name));

        // Native composition collects the tags while composing; only the other paths read them
        // from the supergraph, which parses it.
        const tags =
          composed.result.tags ?? extractTagsFromSupergraph(composed.result.supergraphDocumentNode);
        const schemaMetadata = mergeMetadata(...subgraphsMetadata);
        const metadataAttributes = new SetMap<string, string>();
        for (const [_coord, attrs] of schemaMetadata) {
          for (const attr of attrs) {
            metadataAttributes.add(attr.name, attr.content);
          }
        }

        result = {
          type: 'success',
          result: {
            supergraph: composed.result.supergraph,
            sdl: composed.result.sdl,
            contracts: null,
            tags,
            schemaMetadata: Object.fromEntries(schemaMetadata),
            metadataAttributes: metadataAttributes.toObject(),
          },
        };
      } else {
        result = {
          type: 'failure',
          result: {
            supergraph: composed.result.supergraph ?? null,
            sdl: composed.result.sdl ?? null,
            errors: composed.result.errors,
            contracts: null,
            includesNetworkError: composed.includesNetworkError,
            includesException: composed.includesException,
            tags: null,
            schemaMetadata: null,
            metadataAttributes: null,
          },
        };
      }
    }

    if (!args.contracts?.length) {
      // if no contracts, then compose and return the result
      reportCompositionDuration();
      return result;
    }

    if (result.type == 'failure') {
      reportCompositionDuration();
      return {
        ...result,
        result: {
          ...result.result,
          contracts: args.contracts.map(contract => ({
            id: contract.id,
            result: {
              type: 'failure',
              result: {
                supergraph: null,
                sdl: null,
                includesNetworkError: false,
                includesException: false,
                errors: [
                  {
                    message: 'Skipped contract composition, as default graph composition failed.',
                    source: 'composition',
                  },
                ],
              },
            },
          })),
        },
      };
    }

    const contractCompositionResults = await timed(composeContracts);
    reportCompositionDuration();
    const contractResults: Array<ContractResultType> = args.contracts.map((contract, index) => {
      const compositionResult = contractCompositionResults[index];

      if (compositionResult.type === 'success') {
        return {
          id: contract.id,
          result: {
            type: 'success',
            result: {
              supergraph: compositionResult.result.supergraph,
              sdl: compositionResult.result.sdl,
            },
          },
        } satisfies ContractResultSuccess;
      }

      return {
        id: contract.id,
        result: {
          type: 'failure',
          result: {
            supergraph: null,
            sdl: null,
            errors: compositionResult.result.errors,
            includesNetworkError: compositionResult.includesNetworkError,
            includesException: compositionResult.includesException,
          },
        },
      } satisfies ContractResultFailure;
    });

    const networkErrorContract = contractResults.find(
      (contract): contract is ContractResultFailure =>
        contract.result.type === 'failure' && contract.result.result.includesNetworkError === true,
    );

    // In case any of the contract composition fails, we will fail the whole composition.
    if (networkErrorContract) {
      return {
        type: 'failure',
        result: {
          errors: networkErrorContract.result.result.errors,
          supergraph: null,
          sdl: null,
          tags: null,
          includesNetworkError: true,
          includesException: false,
          schemaMetadata: null,
          metadataAttributes: null,
          contracts: null,
        },
      };
    }

    return {
      ...result,
      result: {
        ...result.result,
        contracts: contractResults,
      },
    };
  };
