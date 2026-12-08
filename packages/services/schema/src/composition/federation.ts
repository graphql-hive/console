import {
  Kind,
  visit,
  type ConstDirectiveNode,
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
import { parseSdl } from '../lib/parse-sdl';
import { SetMap } from '../lib/setmap';
import { trimDescriptions } from '../lib/trim-descriptions';
import type { ComposeAndValidateInput, ExternalComposition } from '../types';
import {
  CompositionResult,
  ContractResultFailure,
  ContractResultSuccess,
  ContractResultType,
} from './shared';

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
    const subgraphs = args.schemas
      .map(schema => {
        deps.logger?.debug(`Parsing subgraph schema SDL (name=%s)`, schema.source);
        return {
          typeDefs: trimDescriptions(parseSdl(schema.raw)),
          name: schema.source,
          url: 'url' in schema && typeof schema.url === 'string' ? schema.url : undefined,
        };
      })
      .map(subgraph => {
        deps.logger?.debug(
          `Extracting link implementations from subgraph (name=%s)`,
          subgraph.name,
        );
        const { matchesImplementation, resolveImportName } = extractLinkImplementations(
          subgraph.typeDefs,
        );
        if (matchesImplementation('https://specs.graphql-hive.com/hive', 'v1.0')) {
          deps.logger?.debug(
            `Found hive link in subgraph. Applying link logic. (name=%s)`,
            subgraph.name,
          );
          // if this subgraph implements the metadata spec
          // then copy metadata from the schema to all fields.
          // @note this is similar to how federation's compose copies join__ directives to fields based on the
          // subgraph that the field is a part of.
          const metaDirectiveName = resolveImportName(
            'https://specs.graphql-hive.com/hive',
            '@meta',
          );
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
        return subgraph;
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
      const native = await timed(() =>
        composeFederationV2(subgraphs, schemaContracts, deps.logger),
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

      composed = await timed(() => compose(subgraphs));
      composeContracts = () =>
        Promise.all(
          contracts.map(async contract => {
            // apply contracts to replace tags with inaccessible directives
            const filteredSubgraphs = applyTagFilterOnSubgraphs(subgraphs, {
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
        const subgraphsMetadata = subgraphs.map(({ name, typeDefs }) =>
          extractMetadata(typeDefs, name),
        );
        const { resolveImportName } = extractLinkImplementations(
          composed.result.supergraphDocumentNode,
        );
        const tagDirectiveName = resolveImportName('https://specs.apollo.dev/tag', '@tag');
        const tagStrategy = createTagDirectiveNameExtractionStrategy(tagDirectiveName);
        const tags = extractTagsFromDocument(composed.result.supergraphDocumentNode, tagStrategy);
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
