import { buildSchema, isAbstractType, isObjectType, type GraphQLSchema } from 'graphql';
import { createNectar } from '@graphql-hive/nectar';
import { mockFieldResolver, mockTypeResolver } from '../store/transport/transport';

/**
 * The demo project the previews show: nectar's storefront-api / production, the one honeycomb's
 * previews show too. For previews and specs only. A preview about a stress case or a broken schema
 * keeps a schema from `shared/test-schemas`.
 */

type Usage = { total: number };
type Owned = { supergraphMetadata: { ownedByServiceNames: string[] | null } | null };
type Answer = {
  target: {
    schemaVersions: { edges: { node: { isValid: boolean; sdl: string | null } }[] };
    latestValidSchemaVersion: {
      sdl: string;
      supergraph: string;
      schemas: { edges: { node: { service?: string; source?: string } }[] };
      explorer: {
        types: ({ name: string; fields?: ({ name: string; usage: Usage } & Owned)[] } & Owned)[];
      };
    };
    documentCollections: {
      edges: {
        node: {
          id: string;
          name: string;
          operations: {
            edges: {
              node: { id: string; name: string; query: string; variables: string | null };
            }[];
          };
        };
      }[];
    };
  };
};

const day = 24 * 3_600_000;
const nectar = createNectar();

const answer = nectar.query<Answer, unknown>(
  `query ApiaryDemo($target: TargetReferenceInput!, $period: DateRangeInput!) {
    target(reference: $target) {
      id
      schemaVersions(first: 10) {
        edges {
          node {
            id
            isValid
            sdl
          }
        }
      }
      latestValidSchemaVersion {
        id
        sdl
        supergraph
        schemas {
          edges {
            node {
              ... on CompositeSchema {
                id
                service
                source
              }
            }
          }
        }
        explorer(usage: { period: $period }) {
          types {
            name
            supergraphMetadata {
              ownedByServiceNames
            }
            ... on GraphQLObjectType {
              fields {
                name
                usage {
                  total
                }
                supergraphMetadata {
                  ownedByServiceNames
                }
              }
            }
            ... on GraphQLInterfaceType {
              fields {
                name
                usage {
                  total
                }
                supergraphMetadata {
                  ownedByServiceNames
                }
              }
            }
          }
        }
      }
      documentCollections {
        edges {
          node {
            id
            name
            operations {
              edges {
                node {
                  id
                  name
                  query
                  variables
                }
              }
            }
          }
        }
      }
    }
  }`,
  {
    target: {
      bySelector: {
        organizationSlug: 'acme',
        projectSlug: 'storefront-api',
        targetSlug: 'production',
      },
    },
    period: {
      from: new Date(nectar.now.getTime() - 30 * day).toISOString(),
      to: nectar.now.toISOString(),
    },
  },
);

const target = answer.data?.target;
if (!target) {
  throw new Error(`nectar has no storefront-api / production: ${answer.errors?.[0]?.message}`);
}
const version = target.latestValidSchemaVersion;

// A service's SDL comes as it was published, which can be indented as a whole.
function dedent(sdl: string): string {
  const lines = sdl.replace(/^\s*\n|\s+$/g, '').split('\n');
  const indent = Math.min(
    ...lines.filter(line => line.trim()).map(line => line.length - line.trimStart().length),
  );
  return lines.map(line => line.slice(indent)).join('\n');
}

/** The API schema as SDL: what a client of the storefront can ask for. */
export const demoSdl = version.sdl;

/** The supergraph the gateway runs. */
export const demoSupergraph = version.supergraph;

/** Each subgraph's own SDL, as its team published it. */
export const demoSubgraphs = version.schemas.edges.flatMap(({ node }) =>
  node.service && node.source ? [{ name: node.service, sdl: dedent(node.source) }] : [],
);

/** One subgraph's SDL, for a preview that shows a single service. */
export const demoSubgraphSdl = demoSubgraphs[0]?.sdl ?? demoSdl;

/** The API schema of the version published before this one, for a diff. */
export const demoPreviousSdl =
  target.schemaVersions.edges
    .map(edge => edge.node)
    .find(one => one.isValid && one.sdl && one.sdl !== demoSdl)?.sdl ?? demoSdl;

// Nothing is behind the schema, so a run is answered the way a Mock run is.
function answering(schema: GraphQLSchema): GraphQLSchema {
  for (const type of Object.values(schema.getTypeMap())) {
    if (isAbstractType(type)) {
      type.resolveType = mockTypeResolver;
    } else if (isObjectType(type) && !type.name.startsWith('__')) {
      for (const field of Object.values(type.getFields())) {
        field.resolve = mockFieldResolver;
      }
    }
  }
  return schema;
}

/** The API schema, built. A local run on it answers with made-up data. */
export const demoSchema = answering(buildSchema(demoSdl));

/** The collections saved in the Lab, with their operations. */
export const demoCollections = target.documentCollections.edges.map(({ node }) => ({
  id: node.id,
  name: node.name,
  operations: node.operations.edges.map(({ node: operation }) => ({
    id: operation.id,
    name: operation.name,
    query: operation.query,
    variables: operation.variables ?? undefined,
  })),
}));

const saved = demoCollections.flatMap(collection => collection.operations);
const savedAs = (name: string) => saved.find(operation => operation.name === name) ?? saved[0]!;

/** The product page's query, the operation a preview starts on. */
export const demoOperation = savedAs('productPage');

/** A short query, for a preview that only needs something to run. */
export const demoSearch = savedAs('search');

/** A subscription, for a preview about events. */
export const demoSubscription = savedAs('orderUpdated');

const count = new Intl.NumberFormat('en-US', { notation: 'compact', maximumFractionDigits: 1 });

const fields = version.explorer.types.flatMap(type =>
  (type.fields ?? []).map(field => ({ coordinate: `${type.name}.${field.name}`, ...field })),
);

const most = Math.max(1, ...fields.map(field => field.usage.total));

/** What the last 30 days say about each field, by schema coordinate. */
export const demoAnnotations = new Map(
  fields.map(field => [
    field.coordinate,
    {
      value:
        field.usage.total === 0
          ? 'no requests in 30d'
          : `${count.format(field.usage.total).toLowerCase()} requests`,
      ratio: field.usage.total / most,
    },
  ]),
);

/** The fields nobody asked for in the last 30 days. */
export const demoUnused = new Set(
  fields.filter(field => field.usage.total === 0).map(field => field.coordinate),
);

/** The subgraph that owns each field, for the fields only one owns. */
export const demoTags = new Map(
  fields.flatMap(field => {
    const owners = field.supergraphMetadata?.ownedByServiceNames ?? [];
    return owners.length === 1 ? [[field.coordinate, { label: owners[0]! }] as const] : [];
  }),
);
