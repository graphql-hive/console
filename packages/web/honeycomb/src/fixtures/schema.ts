import type { ReactNode } from 'react';
import type { TypeIndexLabels } from '../components/blocks/schema/type-index';
import type { StatGroupEntry } from '../components/blocks/stat-group/stat-group';
import type { FilterOption } from '../components/filters/filter-panel/filter-panel';
import type { FieldRow } from './tables';

/** What the Schema pages say around a schema's own names and counts. */
export const schemaWords = {
  lastWeek: 'the last 7 days',
  noRequests: (type: string, range: string) => `Nothing asked for ${type} in ${range}.`,
  inRequests: (type: string, share: number, range: string) =>
    `${type} is in ${share < 1 ? 'under 1' : share}% of requests in ${range}.`,
  noUsage: (type: string) => `Usage of ${type} will show here once this target reports traffic.`,
  unused: 'unused',
  none: '–',
  numbers: {
    types: 'Types',
    acrossSubgraphs: (count: number) => `across ${count} ${count === 1 ? 'subgraph' : 'subgraphs'}`,
    inApiSchema: 'in the API schema',
    fields: 'Fields',
    queried: (count: string) => `${count} queried`,
    unused: 'Unused fields',
    notQueried: (range: string) => `not queried in ${range}`,
    deprecated: 'Deprecated fields',
    noneDeprecated: 'none in the schema',
    noneCalled: 'none gets traffic',
    stillCalled: (count: number) => `${count} still ${count === 1 ? 'gets' : 'get'} traffic`,
  },
  version: (hash: string, day: string, time: string) =>
    `version ${hash}, published ${day.toLowerCase()} ${time}`,
};

/** What kind of project the target is in. Only Federation has subgraphs and metadata. */
export const schemaProjects = ['federation', 'monolith', 'stitching'] as const;

export type SchemaProject = (typeof schemaProjects)[number];

export type SchemaKind = 'root' | 'object' | 'interface' | 'input' | 'enum' | 'union' | 'scalar';

export type SchemaType = {
  name: string;
  kind: SchemaKind;
  /** Requests in the date range that touched the type. */
  requests: number;
  fields: number;
  subgraphs: readonly string[];
  /** Metadata on the type's fields. Only objects and interfaces carry any. */
  metadata?: Record<string, readonly string[]>;
};

const users = ['users'];

/** The types Figma's Schema frames list, with their invented request counts. */
export const schemaTypes: SchemaType[] = [
  {
    name: 'Query',
    kind: 'root',
    requests: 1_200_000,
    fields: 42,
    subgraphs: ['users', 'products', 'orders', 'reviews'],
    metadata: { owner: ['accounts', 'catalog'] },
  },
  {
    name: 'User',
    kind: 'object',
    requests: 486_000,
    fields: 8,
    subgraphs: ['users', 'reviews'],
    metadata: { owner: ['accounts'], pii: ['true'] },
  },
  {
    name: 'Actor',
    kind: 'interface',
    requests: 398_000,
    fields: 4,
    subgraphs: users,
    metadata: { owner: ['accounts'] },
  },
  {
    name: 'Target',
    kind: 'object',
    requests: 342_700,
    fields: 11,
    subgraphs: users,
    metadata: { owner: ['accounts'] },
  },
  {
    name: 'TargetReferenceInput',
    kind: 'input',
    requests: 342_700,
    fields: 3,
    subgraphs: ['projects'],
  },
  {
    name: 'Organization',
    kind: 'object',
    requests: 292_900,
    fields: 14,
    subgraphs: users,
    metadata: { owner: ['accounts'], pii: ['true'] },
  },
  {
    name: 'Mutation',
    kind: 'root',
    requests: 164_900,
    fields: 31,
    subgraphs: ['users', 'orders', 'reviews'],
  },
  {
    name: 'Product',
    kind: 'object',
    requests: 96_400,
    fields: 18,
    subgraphs: ['products', 'inventory'],
    metadata: { owner: ['catalog'], domain: ['catalog'] },
  },
  {
    name: 'Order',
    kind: 'object',
    requests: 88_100,
    fields: 16,
    subgraphs: ['orders', 'payments'],
    metadata: { owner: ['orders'], domain: ['orders'] },
  },
  { name: 'ProjectType', kind: 'enum', requests: 78_200, fields: 3, subgraphs: ['projects'] },
  { name: 'Money', kind: 'scalar', requests: 71_300, fields: 0, subgraphs: ['products'] },
  {
    name: 'Review',
    kind: 'object',
    requests: 44_800,
    fields: 9,
    subgraphs: ['reviews'],
    metadata: { owner: ['reviews'], domain: ['reviews'] },
  },
  { name: 'AccessScope', kind: 'enum', requests: 41_000, fields: 6, subgraphs: users },
  {
    name: 'Project',
    kind: 'object',
    requests: 39_200,
    fields: 12,
    subgraphs: users,
    metadata: { owner: ['accounts'] },
  },
  {
    name: 'Member',
    kind: 'object',
    requests: 31_000,
    fields: 7,
    subgraphs: users,
    metadata: { owner: ['accounts'], pii: ['true'] },
  },
  {
    name: 'SchemaVersion',
    kind: 'object',
    requests: 28_400,
    fields: 10,
    subgraphs: users,
    metadata: { owner: ['accounts'] },
  },
  { name: 'JSON', kind: 'scalar', requests: 22_500, fields: 0, subgraphs: users },
  { name: 'CheckResult', kind: 'union', requests: 18_600, fields: 3, subgraphs: ['checks'] },
  { name: 'SearchResult', kind: 'union', requests: 12_400, fields: 3, subgraphs: ['products'] },
  { name: 'UpdateMeInput', kind: 'input', requests: 9800, fields: 4, subgraphs: users },
];

/** How many types the whole schema has in Figma. The list above is the ones its frames name. */
export const schemaTypeCount = 284;

/** The kind as the schema spells it, beside a type's name. */
export const schemaKindWord: Record<SchemaKind, string> = {
  root: 'type',
  object: 'type',
  interface: 'interface',
  input: 'input',
  enum: 'enum',
  union: 'union',
  scalar: 'scalar',
};

/** The groups of the rail's grouped view. The counts are Figma's, for the whole schema. */
export const schemaKindGroups: { id: SchemaKind; label: string; count: number }[] = [
  { id: 'root', label: 'Root types', count: 2 },
  { id: 'object', label: 'Objects', count: 142 },
  { id: 'interface', label: 'Interfaces', count: 6 },
  { id: 'union', label: 'Unions', count: 9 },
  { id: 'enum', label: 'Enums', count: 38 },
  { id: 'input', label: 'Inputs', count: 71 },
  { id: 'scalar', label: 'Scalars', count: 16 },
];

/** Every field nothing queried in the date range, as Figma's Status: Unused frame lists them. */
export const schemaUnusedFields: FieldRow[] = [
  { name: 'User.handle', type: 'String', subgraph: 'users' },
  { name: 'User.legacyId', type: 'String', subgraph: 'users' },
  { name: 'Organization.billingEmail', type: 'String', subgraph: 'users' },
  { name: 'Organization.legacySlug', type: 'String', subgraph: 'users' },
  { name: 'Organization.cleanId', type: 'ID', subgraph: 'users' },
  { name: 'Product.weightKg', type: 'Float', subgraph: 'products' },
  { name: 'Product.legacySku', type: 'String', subgraph: 'products' },
  { name: 'Product.oldPrice', type: 'Money', subgraph: 'products' },
  { name: 'Review.legacyScore', type: 'Int', subgraph: 'reviews' },
  { name: 'Review.ipAddress', type: 'String', subgraph: 'reviews' },
  { name: 'Review.source', type: 'String', subgraph: 'reviews' },
  { name: 'Order.legacyTotal', type: 'Int', subgraph: 'orders' },
  { name: 'Order.giftNote', type: 'String', subgraph: 'orders' },
  { name: 'Project.legacySettings', type: 'JSON', subgraph: 'users' },
  { name: 'Project.color', type: 'String', subgraph: 'users' },
  { name: 'Query.searchV1', type: '[SearchResult!]!', subgraph: 'products' },
  { name: 'Target.legacyGraph', type: 'String', subgraph: 'users' },
  { name: 'UpdateMeInput.nickname', type: 'String', subgraph: 'users' },
];

/** The four the overview shows before See all. */
export const schemaUnusedPreview = [
  'User.legacyId',
  'Order.legacyTotal',
  'Product.weightKg',
  'Organization.billingEmail',
].map(name => schemaUnusedFields.find(field => field.name === name)!);

const noTraffic = { requests: 'unused', clients: '–', topOperation: '–' };

/** Every deprecated field, most used first. The last two get no traffic. */
export const schemaDeprecatedFields: FieldRow[] = [
  {
    name: 'User.fullName',
    type: 'String!',
    subgraph: 'users',
    requests: '9.7K',
    clients: '2',
    topOperation: 'AccountMenu',
  },
  {
    name: 'Organization.plan',
    type: 'String',
    subgraph: 'users',
    requests: '6.0K',
    clients: '4',
    topOperation: 'OrgSettings',
  },
  {
    name: 'Review.stars',
    type: 'Int',
    subgraph: 'reviews',
    requests: '4.3K',
    clients: '3',
    topOperation: 'ReviewCard',
  },
  {
    name: 'Product.sku',
    type: 'String',
    subgraph: 'products',
    requests: '880',
    clients: '1',
    topOperation: 'ProductPage',
  },
  {
    name: 'User.nickname',
    type: 'String',
    subgraph: 'users',
    requests: '310',
    clients: '1',
    topOperation: 'ProfileCard',
  },
  { name: 'Query.searchV1', type: '[SearchResult!]!', subgraph: 'products', ...noTraffic },
  { name: 'User.handle', type: 'String', subgraph: 'users', ...noTraffic },
];

export const schemaNumbers: StatGroupEntry[] = [
  { label: 'Types', value: '284', change: 'across 14 subgraphs' },
  { label: 'Fields', value: '1,840', change: '1,822 queried' },
  { label: 'Unused fields', value: '18', change: 'not queried in 7 days' },
  { label: 'Deprecated fields', value: '7', change: '5 still get traffic' },
];

/** A schema with nothing to flag. Not drawn in Figma. */
export const schemaNumbersClean: StatGroupEntry[] = [
  schemaNumbers[0]!,
  { label: 'Fields', value: '1,840', change: '1,840 queried' },
  { label: 'Unused fields', value: '0', change: 'not queried in 7 days' },
  { label: 'Deprecated fields', value: '0', change: 'none in the schema' },
];

/** A target that reports no traffic yet: the counts the schema alone can give. */
export const schemaNumbersNoUsage: StatGroupEntry[] = [
  schemaNumbers[0]!,
  { label: 'Fields', value: '1,840', change: 'in the API schema' },
  { label: 'Unused fields', value: '–', change: 'no usage reported yet' },
  { label: 'Deprecated fields', value: '7', change: 'across 5 types' },
];

const option = (value: string): FilterOption => ({ value, label: value });

export const schemaSubgraphOptions = [
  'users',
  'products',
  'reviews',
  'orders',
  'inventory',
  'payments',
].map(option);

export const schemaMetadata: Record<string, FilterOption[]> = {
  owner: ['accounts', 'reviews', 'catalog', 'orders', 'supply', 'payments'].map(option),
  pii: ['true', 'false'].map(option),
  domain: ['catalog', 'orders', 'reviews'].map(option),
};

export const schemaStatusOptions: FilterOption[] = [
  { value: 'all', label: 'All' },
  { value: 'unused', label: 'Unused' },
  { value: 'deprecated', label: 'Deprecated' },
];

export const schemaSortOptions = [
  { value: 'highest', label: 'Highest first' },
  { value: 'alphabetical', label: 'Alphabetical' },
];

export const typeIndexLabels: TypeIndexLabels = {
  index: 'Types',
  sort: 'Sort',
  view: 'View',
  list: 'One list',
  grouped: 'Grouped by kind',
};

type Head = { title: string; lede: ReactNode };

const docs = 'https://the-guild.dev/graphql/hive/docs';

/** The wording of Figma's Screens / Target / Schema, chapter 1 and the overview's empty and error states. */
export const schemaOverview = {
  overline: 'Schema · Last 7 days',
  overlineNoUsage: 'Schema',
  heads: {
    all: {
      title:
        '1,840 fields across 14 subgraphs. 18 haven’t been queried in the last 7 days, and 5 deprecated fields still get traffic.',
      lede: 'The API schema clients query on the default graph, with usage from your gateway. Pick a type to see who calls each of its fields.',
    },
    unused: {
      title: '18 fields haven’t been queried in the last 7 days.',
      lede: '5 arguments of fields that are in use weren’t sent either. Pick a type to see them beside its other fields.',
    },
    deprecated: {
      title: '7 fields are deprecated. 5 of them still get traffic.',
      lede: 'Pick a type to see what each removal would break.',
    },
    // Not drawn in Figma: a schema with no unused field and no deprecated field.
    clean: {
      title:
        '1,840 fields across 14 subgraphs. Every one was queried in the last 7 days, and none is deprecated.',
      lede: 'The API schema clients query on the default graph, with usage from your gateway. Pick a type to see who calls each of its fields.',
    },
    noUsage: {
      title:
        '1,840 fields across 14 subgraphs. Usage will show here once this target reports traffic.',
      lede: 'The API schema clients query on the default graph. Pick a type to read its fields.',
    },
  } satisfies Record<string, Head>,
  views: { label: 'View', reference: 'Reference', sdl: 'SDL' },
  count: (types: number) => `${types} types`,
  summary: {
    unused: (types: number) => `${types} types with unused fields`,
    deprecated: (types: number) => `${types} types with deprecated fields`,
  },
  of: (matching: number, fields: number) => `${matching} of ${fields}`,
  numbers: 'Schema in numbers',
  unused: {
    title: 'Not queried in the last 7 days',
    seeAll: (fields: number) => `See all ${fields}`,
  },
  deprecated: {
    title: 'Deprecated, still called',
    all: 'Deprecated fields',
    seeAll: (fields: number) => `See all ${fields} deprecated`,
  },
  filters: {
    date: 'Date range',
    type: { label: 'Type', list: 'Types', search: 'Find a type', empty: 'No type matches.' },
    field: { label: 'Field', placeholder: 'Type or paste field names', many: 'fields' },
    fieldLabels: { clearAll: 'Clear all', remove: (value: string) => `Remove ${value}` },
    subgraph: {
      label: 'Subgraph',
      list: 'Subgraphs',
      search: 'Find a subgraph',
      empty: 'No subgraph matches.',
      note: 'Keeps the fields that any picked subgraph defines.',
      many: 'subgraphs',
    },
    service: {
      label: 'Service',
      list: 'Services',
      search: 'Find a service',
      empty: 'No service matches.',
      note: 'Keeps the fields that any picked service defines.',
      many: 'services',
    },
    schema: { label: 'Schema', search: 'Find a schema', empty: 'No schema matches.' },
    metadata: {
      label: 'Metadata',
      search: 'Find a value',
      empty: 'No value matches.',
      note: 'A field matches when it has any of the picked values.',
      many: 'values',
    },
    status: {
      label: 'Status',
      list: 'Status',
      empty: 'No status matches.',
      noUsage: 'Unused needs usage data, and this target hasn’t reported any yet.',
    },
  },
  noMatch: {
    title: 'No types match',
    text: 'No type has a field that matches these filters.',
    action: 'Clear filters',
  },
  failed: {
    title: 'Couldn’t load the overview',
    typesTitle: 'Couldn’t load the types.',
    text: 'This error was reported automatically to our technical support team. Error ID: 3f9c21ab',
    retry: 'Retry',
  },
  noSchema: {
    title: 'Hive is waiting for your first schema',
    text: 'Publish a schema with the Hive CLI, and its types and fields show here.',
    docsLink: { label: 'Read the docs', href: `${docs}/schema-registry` },
  },
  notComposed: {
    title: 'No composed schema yet',
    text: 'None of the published versions composed. Open SDL to read a subgraph’s own schema.',
  },
};

type SchemaCounts = {
  fields: number;
  subgraphs: number;
  unused: number;
  deprecated: number;
  stillCalled: number;
};

const counted = (count: number, one: string, many = `${one}s`) =>
  `${count.toLocaleString('en-US')} ${count === 1 ? one : many}`;

/** The overview's headlines for a schema's own counts. `range` is "the last 7 days". */
export function schemaHeadsFor(
  { fields, subgraphs, unused, deprecated, stillCalled }: SchemaCounts,
  range: string,
): typeof schemaOverview.heads {
  const drawn = schemaOverview.heads;
  const size =
    subgraphs > 0
      ? `${counted(fields, 'field')} across ${counted(subgraphs, 'subgraph')}.`
      : `${counted(fields, 'field')}.`;
  const traffic =
    stillCalled === 0
      ? 'no deprecated field gets traffic'
      : `${counted(stillCalled, 'deprecated field')} still ${stillCalled === 1 ? 'gets' : 'get'} traffic`;
  return {
    all: {
      title: `${size} ${unused.toLocaleString('en-US')} ${unused === 1 ? 'hasn’t' : 'haven’t'} been queried in ${range}, and ${traffic}.`,
      lede: drawn.all.lede,
    },
    unused: {
      title: `${counted(unused, 'field')} ${unused === 1 ? 'hasn’t' : 'haven’t'} been queried in ${range}.`,
      lede: 'Pick a type to see them beside its other fields.',
    },
    deprecated: {
      title: `${counted(deprecated, 'field')} ${deprecated === 1 ? 'is' : 'are'} deprecated. ${stillCalled} of them still ${stillCalled === 1 ? 'gets' : 'get'} traffic.`,
      lede: drawn.deprecated.lede,
    },
    clean: {
      title: `${size} Every one was queried in ${range}, and none is deprecated.`,
      lede: drawn.clean.lede,
    },
    noUsage: {
      title: `${size} Usage will show here once this target reports traffic.`,
      lede: drawn.noUsage.lede,
    },
  };
}
