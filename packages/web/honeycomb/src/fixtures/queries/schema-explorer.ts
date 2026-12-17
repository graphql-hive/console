import { Kind, parse, print } from 'graphql';
import { graphql } from '../__generated__';
import type { SchemaCoordinateQuery, SchemaExplorerQuery } from '../__generated__/graphql';
import type { CoordinateOperation } from '../../components/blocks/schema/coordinate-usage';
import type { StatGroupEntry } from '../../components/blocks/stat-group/stat-group';
import type { BarEntry } from '../../components/data/bars/bars';
import type { DateRangeText } from '../../components/filters/date-range-menu/date-range-menu';
import type { FilterOption } from '../../components/filters/filter-panel/filter-panel';
import { formatCount } from '../operations';
import {
  schemaKindGroups,
  schemaKindWord,
  schemaWords,
  type SchemaKind,
  type SchemaProject,
  type SchemaType,
} from '../schema';
import { typeOverlines, typeVerdict, type TypeField, type TypePage } from '../schema-types';
import type { FieldRow } from '../tables';
import { dayLabel, timeOf } from './format';

/** A target's latest composed schema: its SDL, and every type with who asked for it in a period. */
export const SchemaExplorerDocument = graphql(`
  query SchemaExplorer($target: TargetReferenceInput!, $period: DateRangeInput!) {
    target(reference: $target) {
      id
      slug
      hasSchema
      graphqlEndpointUrl
      project {
        id
        slug
        type
      }
      latestSchemaVersion {
        id
        isValid
      }
      latestValidSchemaVersion {
        id
        date
        sdl
        supergraph
        schemas {
          edges {
            node {
              __typename
              ... on CompositeSchema {
                id
                service
                source
                url
              }
            }
          }
        }
        explorer(usage: { period: $period }) {
          subgraphNames
          types {
            __typename
            name
            description
            usage {
              total
              usedByClients
              topOperations(limit: 100) {
                hash
              }
            }
            supergraphMetadata {
              ownedByServiceNames
            }
            ... on GraphQLObjectType {
              interfaces
              fields {
                name
                type
                description
                isDeprecated
                deprecationReason
                usage {
                  total
                  errorTotal
                  usedByClients
                  topOperations(limit: 1) {
                    name
                  }
                }
                supergraphMetadata {
                  ownedByServiceNames
                }
                args {
                  name
                  type
                  description
                  isDeprecated
                  deprecationReason
                  usage {
                    total
                    usedByClients
                  }
                }
              }
            }
            ... on GraphQLInterfaceType {
              interfaces
              fields {
                name
                type
                description
                isDeprecated
                deprecationReason
                usage {
                  total
                  errorTotal
                  usedByClients
                  topOperations(limit: 1) {
                    name
                  }
                }
                supergraphMetadata {
                  ownedByServiceNames
                }
                args {
                  name
                  type
                  description
                  isDeprecated
                  deprecationReason
                  usage {
                    total
                    usedByClients
                  }
                }
              }
            }
            ... on GraphQLInputObjectType {
              inputFields: fields {
                name
                type
                description
                isDeprecated
                deprecationReason
                usage {
                  total
                  usedByClients
                  topOperations(limit: 1) {
                    name
                  }
                }
                supergraphMetadata {
                  ownedByServiceNames
                }
              }
            }
            ... on GraphQLEnumType {
              values {
                name
                description
                isDeprecated
                deprecationReason
                usage {
                  total
                  usedByClients
                }
              }
            }
            ... on GraphQLUnionType {
              members {
                name
                usage {
                  total
                  usedByClients
                }
              }
            }
          }
        }
      }
    }
  }
`);

/** Who asked for one type, field or argument in a period: the operations and the clients. */
export const SchemaCoordinateDocument = graphql(`
  query SchemaCoordinate(
    $target: TargetReferenceInput!
    $period: DateRangeInput!
    $coordinate: String!
  ) {
    target(reference: $target) {
      id
      schemaCoordinateStats(period: $period, schemaCoordinate: $coordinate) {
        totalRequests
        operations {
          edges {
            node {
              id
              name
              operationHash
              count
              percentage
            }
          }
        }
        clients {
          edges {
            node {
              name
              count
              percentage
            }
          }
        }
      }
    }
  }
`);

const units: Record<string, number> = {
  m: 60_000,
  h: 3_600_000,
  d: 86_400_000,
  w: 7 * 86_400_000,
  M: 30 * 86_400_000,
  y: 365 * 86_400_000,
};

// "now-7d" or a date, as the date range menu writes it. Anything else is now.
const momentOf = (text: string, now: Date) => {
  const back = /^now-(\d+)([mhdwMy])$/.exec(text.trim());
  if (back) {
    return new Date(now.getTime() - Number(back[1]) * units[back[2]!]!);
  }
  const typed = text.trim() === 'now' ? Number.NaN : new Date(text).getTime();
  return Number.isNaN(typed) ? now : new Date(typed);
};

/** The date range menu's range as the API takes a period. */
export const periodOf = (range: DateRangeText, now: Date) => ({
  from: momentOf(range.from, now).toISOString(),
  to: momentOf(range.to, now).toISOString(),
});

type Target = NonNullable<SchemaExplorerQuery['target']>;
type Explored = NonNullable<NonNullable<Target['latestValidSchemaVersion']>['explorer']>;
type Named = Explored['types'][number];

const projects: Record<Target['project']['type'], SchemaProject> = {
  FEDERATION: 'federation',
  SINGLE: 'monolith',
  STITCHING: 'stitching',
};

const roots = ['Query', 'Mutation', 'Subscription'];
const builtIn = ['Boolean', 'Float', 'ID', 'Int', 'String'];

const kindOf = (type: Named): SchemaKind =>
  roots.includes(type.name)
    ? 'root'
    : type.__typename === 'GraphQLObjectType'
      ? 'object'
      : type.__typename === 'GraphQLInterfaceType'
        ? 'interface'
        : type.__typename === 'GraphQLInputObjectType'
          ? 'input'
          : type.__typename === 'GraphQLEnumType'
            ? 'enum'
            : type.__typename === 'GraphQLUnionType'
              ? 'union'
              : 'scalar';

type Part = {
  name: string;
  type?: string;
  description?: string | null;
  isDeprecated?: boolean;
  deprecationReason?: string | null;
  usage: {
    total: number;
    errorTotal?: number | null;
    usedByClients?: string[] | null;
    topOperations?: { name: string }[];
  };
  supergraphMetadata?: { ownedByServiceNames?: string[] | null } | null;
  args?: Part[];
};

const partsOf = (type: Named): Part[] =>
  type.__typename === 'GraphQLObjectType' || type.__typename === 'GraphQLInterfaceType'
    ? type.fields
    : type.__typename === 'GraphQLInputObjectType'
      ? type.inputFields
      : type.__typename === 'GraphQLEnumType'
        ? type.values
        : type.__typename === 'GraphQLUnionType'
          ? type.members
          : [];

const fieldOf = (part: Part, owners: readonly string[] | undefined, range: string): TypeField => {
  const clients = part.usage.usedByClients ?? [];
  return {
    name: part.name,
    type: part.type,
    args: part.args?.length ? part.args.map(arg => fieldOf(arg, undefined, range)) : undefined,
    subgraphs: owners && [...(part.supergraphMetadata?.ownedByServiceNames ?? owners)],
    requests: part.usage.total,
    clients: clients.length,
    deprecated: part.isDeprecated || undefined,
    reason: part.deprecationReason ?? undefined,
    verdict: part.isDeprecated ? typeVerdict(part.usage.total, clients, range) : undefined,
    description: part.description ?? undefined,
  };
};

/** A schema as the Schema pages read it, in the shapes the drawn schema had. */
export type SchemaIndex = {
  /** Nectar has no such target, or the target has no schema that composed. */
  missing: boolean;
  /** Nectar has no such target at all. */
  absent: boolean;
  /** Nothing was ever published to the target. */
  unpublished: boolean;
  /** The newest version didn't compose, so an older one is shown. */
  stale: boolean;
  project: SchemaProject;
  endpoint?: string;
  types: SchemaType[];
  pages: Record<string, TypePage>;
  unused: FieldRow[];
  deprecated: FieldRow[];
  kindGroups: { id: SchemaKind; label: string; count: number }[];
  subgraphOptions: FilterOption[];
  mostRequests: number;
  counts: {
    types: number;
    fields: number;
    subgraphs: number;
    unused: number;
    deprecated: number;
    stillCalled: number;
  };
  numbers: StatGroupEntry[];
  sdl: {
    api: string;
    supergraph?: string;
    services: { name: string; sdl: string; url?: string }[];
    /** "version 8f3a2c1, published today 14:02". */
    version: string;
  };
};

const nothing: SchemaIndex = {
  missing: true,
  absent: false,
  unpublished: false,
  stale: false,
  project: 'federation',
  types: [],
  pages: {},
  unused: [],
  deprecated: [],
  kindGroups: [],
  subgraphOptions: [],
  mostRequests: 1,
  counts: { types: 0, fields: 0, subgraphs: 0, unused: 0, deprecated: 0, stillCalled: 0 },
  numbers: [],
  sdl: { api: '', services: [], version: '' },
};

const dash = schemaWords.none;
const number = (value: number) => value.toLocaleString('en-US');

// Each definition of an SDL as its own text, by the name it defines.
// A service's SDL comes as it was published, which can be indented as a whole.
function dedent(sdl: string): string {
  const lines = sdl.replace(/^\s*\n|\s+$/g, '').split('\n');
  const indent = Math.min(
    ...lines.filter(line => line.trim()).map(line => line.length - line.trimStart().length),
  );
  return lines.map(line => line.slice(indent)).join('\n');
}

function definitionsOf(sdl: string): Map<string, string> {
  try {
    return new Map(
      parse(sdl, { noLocation: true }).definitions.flatMap(definition =>
        'name' in definition && definition.name && definition.kind !== Kind.DIRECTIVE_DEFINITION
          ? [[definition.name.value, print(definition)] as const]
          : [],
      ),
    );
  } catch {
    return new Map();
  }
}

/**
 * Nectar's answer as the Schema overview, the type pages and the SDL view take a schema. `range`
 * is the date range in words, for what a headline says about it: "the last 7 days".
 */
export function toSchemaIndex(
  data: SchemaExplorerQuery | undefined,
  now: Date,
  range = schemaWords.lastWeek,
): SchemaIndex {
  const target = data?.target;
  const version = target?.latestValidSchemaVersion;
  const explorer = version?.explorer;
  if (!target || !version || !explorer) {
    return {
      ...nothing,
      absent: !target,
      unpublished: target ? !target.hasSchema : false,
      project: target ? projects[target.project.type] : 'federation',
    };
  }
  const definitions = definitionsOf(version.sdl ?? '');
  const everyRequest = Math.max(
    1,
    explorer.types
      .filter(type => roots.includes(type.name))
      .reduce((sum, type) => sum + type.usage.total, 0),
  );
  const types: SchemaType[] = [];
  const pages: Record<string, TypePage> = {};
  const unused: FieldRow[] = [];
  const deprecated: (FieldRow & { total: number })[] = [];
  let fieldCount = 0;

  for (const type of explorer.types) {
    if (builtIn.includes(type.name)) {
      continue;
    }
    const kind = kindOf(type);
    const owners = type.supergraphMetadata?.ownedByServiceNames ?? [];
    const parts = partsOf(type);
    const fields = parts.map(part => fieldOf(part, owners, range));
    const subgraphs = [...new Set([...owners, ...fields.flatMap(field => field.subgraphs ?? [])])];
    types.push({
      name: type.name,
      kind,
      requests: type.usage.total,
      fields: fields.length,
      subgraphs,
    });

    const resolves = kind === 'root' || kind === 'object' || kind === 'interface';
    const share = Math.round((type.usage.total / everyRequest) * 100);
    const title =
      type.usage.total === 0
        ? schemaWords.noRequests(type.name, range)
        : schemaWords.inRequests(type.name, share, range);
    pages[type.name] = {
      name: type.name,
      kind,
      keyword: schemaKindWord[kind],
      overline: typeOverlines[kind],
      subgraphs,
      implements:
        'interfaces' in type && type.interfaces.length > 0
          ? type.interfaces.join(' & ')
          : undefined,
      description: type.description ?? undefined,
      title,
      titleRuleOff: title,
      titleNoUsage: schemaWords.noUsage(type.name),
      rows: kind === 'union' ? 'members' : kind === 'enum' ? 'values' : 'fields',
      resolves,
      requests: type.usage.total,
      clients: type.usage.usedByClients?.length ?? 0,
      operations: type.usage.topOperations.length,
      fields,
      sdl: definitions.get(type.name) ?? `${schemaKindWord[kind]} ${type.name}`,
    };

    if (kind === 'union' || kind === 'enum' || kind === 'scalar') {
      continue;
    }
    fieldCount += fields.length;
    for (const [index, field] of fields.entries()) {
      const row = {
        name: `${type.name}.${field.name}`,
        type: field.type ?? '',
        subgraph: field.subgraphs?.[0] ?? dash,
      };
      if (field.requests === 0) {
        unused.push(row);
      }
      if (field.deprecated) {
        const called = field.requests > 0;
        deprecated.push({
          ...row,
          total: field.requests,
          requests: called ? formatCount(field.requests) : schemaWords.unused,
          clients: called ? String(field.clients) : dash,
          topOperation: parts[index]?.usage.topOperations?.[0]?.name ?? dash,
        });
      }
    }
  }

  deprecated.sort((a, b) => b.total - a.total);
  const stillCalled = deprecated.filter(field => field.total > 0).length;
  const subgraphs = explorer.subgraphNames.length;
  const counts = {
    types: types.length,
    fields: fieldCount,
    subgraphs,
    unused: unused.length,
    deprecated: deprecated.length,
    stillCalled,
  };
  const services = version.schemas.edges.flatMap(({ node }) =>
    node.__typename === 'CompositeSchema' && node.service
      ? [{ name: node.service, sdl: dedent(node.source), url: node.url ?? undefined }]
      : [],
  );

  return {
    missing: false,
    absent: false,
    unpublished: false,
    stale: target.latestSchemaVersion?.id !== version.id,
    project: projects[target.project.type],
    endpoint: target.graphqlEndpointUrl ?? undefined,
    types,
    pages,
    unused,
    deprecated: deprecated.map(({ total: _, ...row }) => row),
    kindGroups: schemaKindGroups
      .map(group => ({ ...group, count: types.filter(type => type.kind === group.id).length }))
      .filter(group => group.count > 0),
    subgraphOptions: explorer.subgraphNames.map(name => ({ value: name, label: name })),
    mostRequests: Math.max(1, ...types.map(type => type.requests)),
    counts,
    numbers: [
      {
        label: schemaWords.numbers.types,
        value: number(types.length),
        change:
          subgraphs > 0
            ? schemaWords.numbers.acrossSubgraphs(subgraphs)
            : schemaWords.numbers.inApiSchema,
      },
      {
        label: schemaWords.numbers.fields,
        value: number(fieldCount),
        change: schemaWords.numbers.queried(number(fieldCount - unused.length)),
      },
      {
        label: schemaWords.numbers.unused,
        value: number(unused.length),
        change: schemaWords.numbers.notQueried(range),
      },
      {
        label: schemaWords.numbers.deprecated,
        value: number(deprecated.length),
        change:
          deprecated.length === 0
            ? schemaWords.numbers.noneDeprecated
            : stillCalled === 0
              ? schemaWords.numbers.noneCalled
              : schemaWords.numbers.stillCalled(stillCalled),
      },
    ],
    sdl: {
      api: version.sdl ?? '',
      supergraph: version.supergraph ?? undefined,
      services,
      version: schemaWords.version(
        version.id.slice(0, 7),
        dayLabel(version.date, now),
        timeOf(version.date),
      ),
    },
  };
}

const percent = (share: number) => (share < 0.005 ? '<1%' : `${Math.round(share * 100)}%`);

/** Who asked for a coordinate: its operations, most requests first, and its clients as bars. */
export function toCoordinateUsage(
  data: SchemaCoordinateQuery | undefined,
): { operations: CoordinateOperation[]; clients: BarEntry[] } | undefined {
  const stats = data?.target?.schemaCoordinateStats;
  if (!stats) {
    return undefined;
  }
  const operations = stats.operations.edges
    .map(edge => edge.node)
    .sort((a, b) => b.count - a.count);
  const clients = stats.clients.edges.map(edge => edge.node).sort((a, b) => b.count - a.count);
  return {
    operations: operations.map(operation => ({
      hash: operation.operationHash.slice(0, 4),
      name: operation.name,
      requests: formatCount(operation.count),
      ofTotal: percent(operation.percentage / 100),
    })),
    clients: clients.map(client => ({
      label: client.name,
      value: percent(client.percentage / 100),
      share: client.percentage / 100,
    })),
  };
}
