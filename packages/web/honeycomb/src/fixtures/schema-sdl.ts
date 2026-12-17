import type { SdlAnnotation, SdlTag } from '@graphql-hive/apiary/components';
import type { CoordinateHoverCardProps } from '../components/blocks/schema/coordinate-hover-card';
import type { CoordinateUsageProps } from '../components/blocks/schema/coordinate-usage';
import { formatCount } from './operations';
import { schemaSubgraphOptions, type SchemaProject } from './schema';
import {
  coordinateUsageLabels,
  drawnTypes,
  fieldUsage,
  typePages,
  type TypeField,
  type TypePage,
} from './schema-types';

const pages = drawnTypes.map(name => typePages[name]!);
const join = (list: readonly TypePage[]) => list.map(page => page.sdl).join('\n\n');

const federationHead = `extend schema @link(
  url: "https://specs.apollo.dev/federation/v2.3"
  import: ["@key", "@shareable", "@inaccessible"]
)`;

// Invented: Figma draws the API schema and one subgraph, not the supergraph.
const supergraphHead = `enum join__Graph {
${schemaSubgraphOptions
  .map(
    option =>
      `  ${option.value.toUpperCase()} @join__graph(name: "${option.value}", url: "https://${option.value}.acme.example/graphql")`,
  )
  .join('\n')}
}`;

export const apiSchema = 'api';
export const supergraph = 'supergraph';

/** The Schema filter's choices. Monolith has one schema, so no filter. Stitching makes no supergraph. */
export const sdlSchemaOptions = (project: SchemaProject) =>
  project === 'monolith'
    ? []
    : [
        { value: apiSchema, label: 'API schema' },
        ...(project === 'federation' ? [{ value: supergraph, label: 'Supergraph' }] : []),
        ...schemaSubgraphOptions.map(option => ({ value: option.value, label: option.value })),
      ];

export type SdlSchema = { sdl: string; status: string; types: readonly TypePage[] };

// Invented: the drawn types again under other names, to make a schema long enough to scroll.
const areas = ['Billing', 'Catalog', 'Checkout', 'Inventory', 'Shipping', 'Search', 'Support'];
const largePages = [
  ...pages,
  ...Array.from({ length: 28 }, (_, round) =>
    pages.map(page => {
      const name = `${areas[round % areas.length]}${page.name}${round < areas.length ? '' : Math.floor(round / areas.length) + 1}`;
      return {
        ...page,
        name,
        sdl: page.sdl.replace(new RegExp(`\\b${page.name}\\b`, 'g'), name),
      };
    }),
  ).flat(),
];

/**
 * The SDL the Schema filter picks. A service's own SDL has no federation directives. `large` makes
 * the composed schema a few thousand lines long.
 */
export function sdlSchema(
  schema: string,
  project: SchemaProject,
  composed = true,
  large = false,
): SdlSchema {
  if (schema === apiSchema || schema === supergraph) {
    const types = large ? largePages : pages;
    return {
      types,
      sdl: schema === supergraph ? `${supergraphHead}\n\n${join(types)}` : join(types),
      status: composed
        ? '4,212 lines · 284 types · version 8f3a2c1, published today 14:02'
        : '4,212 lines · 284 types · version c40de71, the last to compose, published yesterday 16:40',
    };
  }
  const defined = pages.filter(page => page.subgraphs.includes(schema));
  // The drawn types don't cover every subgraph, so one without any borrows a type to show.
  const own =
    defined.length > 0
      ? defined
      : [pages[schemaSubgraphOptions.findIndex(option => option.value === schema) % pages.length]!];
  const sdl = project === 'federation' ? `${federationHead}\n\n${join(own)}` : join(own);
  return {
    types: own,
    sdl,
    status: `${schema} ${project === 'stitching' ? 'service' : 'subgraph'} · ${sdl.split('\n').length} lines · ${own.length} ${own.length === 1 ? 'type' : 'types'} · https://${schema}.acme.example/graphql · published today 14:02`,
  };
}

/** A target's schema as the SDL view reads it: the composed SDL, each service's own, and its types. */
export type SdlSource = {
  api: string;
  supergraph?: string;
  services: readonly { name: string; sdl: string; url?: string }[];
  /** "version 8f3a2c1, published today 14:02". */
  version: string;
  pages: readonly TypePage[];
};

/** The Schema filter's choices for a schema with these subgraphs. */
export const sdlOptionsOf = (project: SchemaProject, subgraphs: readonly string[]) =>
  project === 'monolith'
    ? []
    : [
        { value: apiSchema, label: 'API schema' },
        ...(project === 'federation' ? [{ value: supergraph, label: 'Supergraph' }] : []),
        ...subgraphs.map(name => ({ value: name, label: name })),
      ];

const count = (amount: number, word: string) =>
  `${formatCount(amount)} ${amount === 1 ? word : `${word}s`}`;

/** The SDL the Schema filter picks, from a target's own schema. */
export function sdlSchemaOf(
  schema: string,
  project: SchemaProject,
  source: SdlSource,
  composed = true,
): SdlSchema {
  const service = source.services.find(other => other.name === schema);
  if (!service) {
    const sdl = (schema === supergraph ? source.supergraph : undefined) ?? source.api;
    const version = composed
      ? source.version
      : source.version.replace(', published', ', the last to compose, published');
    return {
      types: source.pages,
      sdl,
      status: `${count(sdl.split('\n').length, 'line')} · ${count(source.pages.length, 'type')} · ${version}`,
    };
  }
  const own = source.pages.filter(page => page.subgraphs.includes(schema));
  const published = source.version.slice(source.version.indexOf('published'));
  return {
    types: own,
    sdl: service.sdl,
    status: [
      `${schema} ${project === 'stitching' ? 'service' : 'subgraph'}`,
      count(service.sdl.split('\n').length, 'line'),
      count(own.length, 'type'),
      ...(service.url ? [service.url] : []),
      published,
    ].join(' · '),
  };
}

const coordinateOf = (page: TypePage, field: TypeField) => `${page.name}.${field.name}`;
const listed = (page: TypePage) =>
  page.kind === 'union' || page.kind === 'scalar' ? [] : page.fields.filter(field => !field.hidden);

/** Requests beside each field, with a mark on a field whose error rate stands out. */
export function sdlAnnotations(types: readonly TypePage[]): Map<string, SdlAnnotation> {
  const most = Math.max(1, ...types.flatMap(page => listed(page).map(field => field.requests)));
  return new Map(
    types.flatMap(page =>
      listed(page).map(field => [
        coordinateOf(page, field),
        field.requests === 0
          ? { value: 'unused' }
          : {
              value: formatCount(field.requests),
              ratio: field.requests / most,
              error:
                field.errorRate !== undefined && field.errorRate >= 2
                  ? `${field.errorRate.toFixed(1)}% errors`
                  : undefined,
            },
      ]),
    ),
  );
}

/** In a subgraph's own SDL: the fields another subgraph also defines. */
export function sdlTags(types: readonly TypePage[]): Map<string, SdlTag> {
  return new Map(
    types.flatMap(page =>
      listed(page)
        .filter(field => (field.subgraphs?.length ?? 0) > 1)
        .map(field => [coordinateOf(page, field), { label: 'shared' }]),
    ),
  );
}

/** Finds `User.fullName` among the types of the SDL on screen. */
export function sdlField(
  types: readonly TypePage[],
  coordinate: string | undefined,
): { page: TypePage; field: TypeField } | undefined {
  const [typeName, fieldName] = (coordinate ?? '').split('.');
  const page = types.find(other => other.name === typeName);
  const field = page ? listed(page).find(other => other.name === fieldName) : undefined;
  return page && field ? { page, field } : undefined;
}

/** Every field of the SDL on screen, with its type. */
export const sdlFields = (types: readonly TypePage[]) =>
  types.flatMap(page => listed(page).map(field => ({ page, field })));

const clientsWord = (count: number) => (count === 1 ? '1 client' : `${count} clients`);

/** The usage tray beside the SDL for one field. `tryable` says whether Try this field belongs on it. */
export function sdlUsage(
  page: TypePage,
  field: TypeField,
  project: SchemaProject,
  /** The date range in words: "the last 7 days". */
  period = 'the last 7 days',
): Pick<
  CoordinateUsageProps,
  'labels' | 'headline' | 'summary' | 'stats' | 'requestsChart' | 'clients' | 'publishedBy'
> & { rows?: NonNullable<CoordinateUsageProps['operations']>['rows']; tryable: boolean } {
  const usage = fieldUsage(page, field.name);
  const used = field.requests > 0;
  const subgraph = field.subgraphs?.[0] ?? page.subgraphs[0];
  const reason = field.reason ? `Deprecation reason: ${field.reason}. ` : '';
  return {
    labels: coordinateUsageLabels(coordinateOf(page, field)),
    headline: !used
      ? `Not queried in ${period}.`
      : field.deprecated
        ? `Deprecated, but ${clientsWord(field.clients)} still ${field.clients === 1 ? 'calls' : 'call'} it.`
        : `In ${formatCount(field.requests)} requests from ${clientsWord(field.clients)}.`,
    summary: used ? usage?.summary : `${reason}This field is not used by any client.`,
    // The grid holds four.
    stats: usage?.stats?.slice(0, 4),
    requestsChart: usage?.requestsChart,
    rows: usage?.operations,
    clients: usage?.clients ? { items: usage.clients } : undefined,
    tryable: used && (usage?.tryable ?? false),
    publishedBy:
      project === 'monolith' || !subgraph
        ? undefined
        : {
            subgraph,
            note: project === 'stitching' ? 'service' : 'subgraph',
            metadata: project === 'federation' ? field.metadata : undefined,
          },
  };
}

/** What hovering a field in the SDL shows. */
export function sdlHoverCard(
  page: TypePage,
  field: TypeField,
  project: SchemaProject,
  period = 'the last 7 days',
): Omit<CoordinateHoverCardProps, 'links'> {
  const usage = fieldUsage(page, field.name);
  const errors =
    field.errorRate !== undefined && field.errorRate >= 2
      ? ` ${field.errorRate.toFixed(1)}% of resolutions returned an error.`
      : '';
  return {
    overline: project === 'monolith' ? 'Field' : 'Field · Defined in',
    subgraphs: project === 'monolith' ? [] : (field.subgraphs ?? page.subgraphs),
    coordinate: coordinateOf(page, field),
    body:
      field.requests === 0
        ? `Not queried in ${period}.`
        : `In ${formatCount(field.requests)} requests from ${clientsWord(field.clients)} in ${period}.${errors}`,
    metadata: project === 'federation' ? field.metadata : undefined,
    operations: usage?.operations
      ?.slice(0, 2)
      .map(({ hash, name, requests }) => ({ hash, name, requests })),
  };
}

/** The wording of Figma's SDL view, chapters 6, 7 and 9. */
export const sdlText = {
  requests: 'Requests',
  openType: 'Open the type',
  tryIt: 'Try it',
  empty: {
    title: 'No field selected',
    body: 'Select a field in the schema to see who uses it.',
  },
  head: (schema: string, project: SchemaProject, range: string) => {
    const period = range.toLowerCase();
    if (project === 'monolith') {
      return {
        title: `The schema, with the ${period} of traffic beside every field.`,
        lede: 'This is the schema your clients can query. Bars show each field’s share of requests.',
      };
    }
    if (schema === apiSchema) {
      return {
        title: `The API schema, with the ${period} of traffic beside every field.`,
        lede:
          project === 'stitching'
            ? 'This is the composed schema your clients can query. Bars show each field’s share of requests. Pick a service to read its own SDL instead.'
            : 'This is the composed schema your clients can query. Bars show each field’s share of requests on the default graph. Pick a subgraph to read its own SDL instead.',
      };
    }
    // Invented: Figma doesn't draw the supergraph.
    if (schema === supergraph) {
      return {
        title: `The supergraph, with the ${period} of traffic beside every field.`,
        lede: 'This is what the gateway reads: the composed schema with the directives that say which subgraph resolves each field.',
      };
    }
    return project === 'stitching'
      ? {
          title: `The ${schema} service, with the ${period} of traffic beside its fields.`,
          lede: 'This service’s own published SDL, before stitching. Requests are counted on the composed schema, so a field shared with another service shows the total for that field.',
        }
      : {
          title: `The ${schema} subgraph, with the ${period} of traffic beside its fields.`,
          lede: 'This subgraph’s own published SDL, before composition. Requests are counted on the composed graph, so a field shared with another subgraph shows the total for that field.',
        };
  },
  notComposed: {
    title: 'Nothing has composed on this target yet.',
    lede: (project: SchemaProject) =>
      project === 'monolith'
        ? 'The schema appears here once a publish composes.'
        : `The API schema appears here once a publish composes. Until then you can read each ${project === 'stitching' ? 'service' : 'subgraph'}’s own SDL.`,
    emptyTitle: 'No composed schema yet',
    emptyBody: (project: SchemaProject) =>
      project === 'monolith'
        ? 'None of the published versions composed.'
        : `None of the published versions composed. Pick a ${project === 'stitching' ? 'service' : 'subgraph'} to see its own SDL.`,
  },
  failed: {
    title: 'Couldn’t load the schema',
    body: 'This error was reported automatically to our technical support team. Error ID: 3f9c21ab',
    retry: 'Retry',
  },
};
