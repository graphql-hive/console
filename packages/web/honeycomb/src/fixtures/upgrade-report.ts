/** Example content for the Upgrade report screen. Not shipped. */
import type { FactEntry } from '@graphql-hive/honeycomb-primitives';
import type { CompositionError } from '../components/data/composition-errors/composition-errors';
import { deprecationError } from './composition';

const v1 = 'Composition 1';
const v2 = 'Composition 2';

const supergraphHead = `schema
  @link(url: "https://specs.apollo.dev/link/v1.0")
  @link(url: "https://specs.apollo.dev/join/v0.3", for: EXECUTION) {
  query: Query
}

enum join__Graph {
  CATALOG @join__graph(name: "catalog", url: "https://catalog.example.com/graphql")
  INVENTORY @join__graph(name: "inventory", url: "https://inventory.example.com/graphql")
}

interface Product @join__type(graph: CATALOG) @join__type(graph: INVENTORY) {
  sku: ID!
  price: Money
}
`;

const supergraphTail = `
type Magazine implements Product
  @join__type(graph: CATALOG, key: "sku") {
  sku: ID!
  price: Money @join__field(graph: CATALOG)
  issue: Int
}

type Order @join__type(graph: CATALOG, key: "id") {
  id: ID!
  total: Money
  items: [Product!]!
}

type Query @join__type(graph: CATALOG) @join__type(graph: INVENTORY) {
  book(sku: ID!): Book @join__field(graph: CATALOG)
  orders(first: Int): [Order!]! @join__field(graph: CATALOG)
  inStock: [Book!]! @join__field(graph: INVENTORY)
}

scalar Money @join__type(graph: CATALOG) @join__type(graph: INVENTORY)
`;

const book = (price: string, stock: string) => `
type Book implements Product
  @join__type(graph: CATALOG, key: "sku")
  @join__type(graph: INVENTORY, key: "sku") {
  sku: ID!
  price: Money ${price}
  title: String
  stock: Int ${stock}
}
`;

export const supergraphBefore =
  supergraphHead +
  book('@join__field(graph: CATALOG)', '@join__field(graph: INVENTORY, usedOverridden: true)') +
  supergraphTail;

export const supergraphAfter =
  supergraphHead +
  book('@join__field(graph: CATALOG, type: "Money")', '@join__field(graph: INVENTORY)') +
  supergraphTail;

const moreErrors: CompositionError[] = [
  {
    message:
      'Type of field "Order.total" is incompatible across subgraphs: it has type "Money" in subgraph "catalog" but type "Float" in subgraph "inventory".',
    code: 'FIELD_TYPE_MISMATCH',
  },
  {
    message:
      'Non-shareable field "Product.name" is resolved from multiple subgraphs: it is resolved from subgraphs "catalog" and "inventory" and defined as non-shareable in subgraph "catalog".',
    code: 'INVALID_FIELD_SHARING',
  },
  { message: 'Unknown type "Warehouse".' },
  {
    message:
      'Non-shareable field "Book.title" is resolved from multiple subgraphs: it is resolved from subgraphs "catalog" and "inventory".',
    code: 'INVALID_FIELD_SHARING',
  },
  {
    message:
      'Field "Query.inStock" of type "[Book!]!" is defined in some but not all subgraphs that define "Query".',
    code: 'SATISFIABILITY_ERROR',
  },
  {
    message:
      'Enum type "Format" is used as both input and output, but value "AUDIO" is not defined in subgraph "inventory".',
    code: 'ENUM_VALUE_MISMATCH',
  },
  {
    message: 'On type "Magazine", for @key(fields: "issn"): cannot query field "issn".',
    code: 'KEY_INVALID_FIELDS',
  },
  {
    message:
      'Argument "Query.orders(first:)" has default value 10 in subgraph "catalog" but 20 in subgraph "billing".',
    code: 'FIELD_ARGUMENT_DEFAULT_MISMATCH',
  },
  {
    message: 'Interface type "Product" is missing field "weight" required by subgraph "inventory".',
    code: 'INTERFACE_FIELD_NO_IMPLEM',
  },
  {
    message:
      'Directive "@tag" is applied with a different "name" in subgraphs "catalog" and "billing".',
    code: 'DIRECTIVE_DEFINITION_INVALID',
  },
  {
    message:
      'Field "Order.items" has an @requires that selects "Product.weight", which no subgraph can resolve.',
    code: 'REQUIRES_INVALID_FIELDS',
  },
  {
    message:
      'Type "Shipment" is an object in subgraph "inventory" but an interface in subgraph "billing".',
    code: 'TYPE_KIND_MISMATCH',
  },
  {
    message:
      'Field "Book.stock" is marked @external in subgraph "catalog" but is never used there.',
    code: 'EXTERNAL_UNUSED',
  },
];

export const upgradeReportErrors = {
  one: [deprecationError],
  many: [deprecationError, ...moreErrors],
  contract: [
    {
      message: 'Type "Refund" is in the API schema but all of its fields are @inaccessible.',
      code: 'ONLY_INACCESSIBLE_CHILDREN',
    },
  ],
} satisfies Record<string, readonly CompositionError[]>;

/** How many errors show before Show more. */
export const upgradeReportErrorsShown = 4;

export const upgradeReportTargets = {
  few: ['production', 'staging', 'development'],
  preview: ['production', 'staging', 'development', 'preview'],
  many: [
    'production',
    'billing-production',
    'staging',
    'billing-staging',
    'development',
    'preview',
    'load-test',
    'sandbox',
  ],
} as const;

type Tone = 'success' | 'danger' | 'warning' | 'neutral';

const facts = (
  result: { label: string; tone: Tone },
  target: string,
  version: string,
  took?: string,
  versions: readonly [string, string] = [v1, v2],
): FactEntry[] => [
  { label: 'Result', value: result.label, kind: 'status', tone: result.tone },
  { label: 'Target', value: target },
  { label: 'Version', value: version, kind: version === 'None' ? 'text' : 'code' },
  { label: 'Now', value: versions[0] },
  { label: 'Compared with', value: versions[1] },
  { label: 'Build', value: '0.27.3', kind: 'code' },
  ...(took ? [{ label: 'Took', value: took, kind: 'code' } as const] : []),
];

const ready = { label: 'Ready', tone: 'success' } as const;
const failing = { label: 'Fails', tone: 'danger' } as const;

export const upgradeReportFacts = {
  fails: facts(failing, 'production', '8f3a2c1', '412 ms'),
  'output changes': facts(ready, 'staging', '5d07af2', '386 ms', [v2, v1]),
  ready: facts(ready, 'development', 'c41e90b', '394 ms', [v2, v1]),
  'supergraph changed': facts(ready, 'staging', '5d07af2', '386 ms', [v2, v1]),
  'contract fails': facts(
    { label: '1 contract fails', tone: 'danger' },
    'production',
    '8f3a2c1',
    '386 ms',
  ),
  native: facts({ label: 'Different', tone: 'warning' }, 'production', '8f3a2c1', '731 ms', [
    'Legacy v1',
    'Native',
  ]),
  'nothing to compose': facts({ label: 'No schema yet', tone: 'neutral' }, 'preview', 'None'),
  running: facts({ label: 'Running', tone: 'neutral' }, 'production', '8f3a2c1'),
  'couldn’t run': facts({ label: 'Couldn’t run', tone: 'danger' }, 'production', '8f3a2c1'),
};

export const upgradeReportHeads = {
  fails: {
    title: 'production doesn’t compose on Composition 2.',
    lede: 'One error between two subgraphs. Fix it before 15 Jan 2027, when production moves.',
  },
  'output changes': {
    title: 'staging is on Composition 2, and one contract changed.',
    lede: 'public-api gained two arguments compared with Composition 1. Review them before you move production.',
  },
  ready: {
    title: 'development is on Composition 2, and nothing changed.',
    lede: 'Clients and the gateway see the same schema as on Composition 1.',
  },
  'supergraph changed': {
    title: 'staging composes on Composition 2, but its supergraph is different.',
    lede: 'Clients see the same schema. Review how the gateway could be affected before you move production.',
  },
  'contract fails': {
    title: 'production composes on Composition 2, but one contract doesn’t.',
    lede: 'From 15 Jan 2027 partner keeps its last supergraph, and checks on production fail until it’s fixed.',
  },
  'many errors': {
    title: 'production doesn’t compose on Composition 2.',
    lede: '14 errors across three subgraphs. Fix them before 15 Jan 2027, when production moves.',
  },
  native: {
    title: 'production’s supergraph is different on Native.',
    lede: 'Review how the differences could affect your gateway before you switch. Contracts aren’t compared.',
  },
  'nothing to compose': {
    title: 'preview has no schema to compose.',
    lede: 'Publish a schema to preview, and the report runs on it.',
  },
  running: {
    title: 'Composing production on Composition 2.',
    lede: 'The report recomposes the last version that composed, and compares the result with what is served now.',
  },
  'couldn’t run': {
    title: 'The report for production couldn’t run.',
    lede: 'Nothing changed on production. It still composes on Composition 1.',
  },
};

const same = { status: 'Same', tone: 'success' } as const;

export const upgradeReport = {
  back: 'Composition',
  overline: { version: 'Composition 2 report', native: 'Native report' },
  target: 'Target',
  ran: { today: 'Ran today 14:02', yesterday: 'Ran yesterday 09:15', now: 'Ran just now' },
  running: 'Running',
  copy: 'Copy subgraphs JSON',
  run: 'Run again',
  outOfDate: {
    lead: 'production was published after this report ran.',
    text: 'The result may be out of date.',
  },
  about: 'About this report',
  news: {
    title: 'New in Composition 2',
    notes: [
      'A field can’t be deprecated when the interface field it implements isn’t. GraphQL.js 17 rejects such a schema.',
      'Contracts keep the untagged arguments of a field they include.',
    ],
    link: 'All changes',
  },
  fix: 'What to fix',
  fixIn: (contract: string) => `What to fix in ${contract}`,
  showMore: (count: number) => `Show ${count} more`,
  output: {
    title: 'Output changes',
    waiting: 'The supergraph and the API schema can be compared once production composes.',
    same: [
      { label: 'API schema', ...same },
      { label: 'Supergraph', ...same },
    ],
    supergraphChanged: [
      { label: 'API schema', ...same },
      { label: 'Supergraph', status: 'Changed', tone: 'warning' as const },
    ],
  },
  contracts: {
    title: 'Contracts',
    other: 'Other contracts',
    skipped: '3 contracts were skipped, because the default graph doesn’t compose.',
    all: ['public-api', 'partner', 'internal'].map(label => ({ label, ...same })),
    withoutPublicApi: ['partner', 'internal'].map(label => ({ label, ...same })),
    withoutPartner: ['public-api', 'internal'].map(label => ({ label, ...same })),
  },
  contractChanges: {
    title: 'public-api changes',
    changes: [
      { coordinate: 'Query.users(first:)', change: 'Argument added' },
      { coordinate: 'Query.orders(after:)', change: 'Argument added' },
    ],
  },
  diff: {
    title: {
      version: '5d07af2 on Composition 1 → Composition 2',
      native: '8f3a2c1 on Legacy v1 → Native',
    },
    summary: ({ added, removed }: { added: number; removed: number }) =>
      `${added} added, ${removed} removed`,
    download: 'Download',
    labels: {
      view: 'What to show',
      diff: 'Diff',
      full: 'Full schema',
      tooLarge: 'These supergraphs are too large to compare here. Download them instead.',
    },
  },
  empty: {
    title: 'No schema published',
    message: 'Composition 2 has nothing to compose on this target yet.',
    docs: 'Read the docs',
  },
  failed: {
    title: 'Couldn’t run the report.',
    message:
      'This error was reported automatically to our technical support team. Error ID: 3f9c21ab',
    retry: 'Retry',
  },
  runningBlocks: ['What to fix', 'Output changes'] as const,
  toasts: { copied: 'Subgraphs JSON copied' },
};

const count = (items: number, one: string, more: string) => `${items} ${items === 1 ? one : more}`;

/** What a report nectar answered with is about, for the wording below. */
export type ReportWords = {
  target: string;
  from: string;
  to: string;
  errors: number;
  /** The contracts that changed or fail, by name. */
  contracts: readonly string[];
  /** The day targets move to the new version: "15 Jan 2027". */
  due?: string;
};

const by = (due: string | undefined) => (due ? ` before ${due}, when it moves` : '');

/** The heads and the wording around a report nectar answered with, after Figma's for each result. */
export const upgradeReportFor = {
  overline: (to: string) => `${to} report`,
  news: (to: string) => `New in ${to}`,
  ran: (day: string, time: string) => `Ran ${day.toLowerCase()} ${time}`,
  outOfDate: (target: string) => `${target} was published after this report ran.`,
  diffTitle: (version: string, from: string, to: string) => `${version} on ${from} → ${to}`,
  waiting: (target: string) =>
    `The supergraph and the API schema can be compared once ${target} composes.`,
  skipped: (contracts: number) =>
    `${count(contracts, 'contract was', 'contracts were')} skipped, because the default graph doesn’t compose.`,
  changesIn: (contract: string) => `${contract} changes`,
  empty: (to: string) => `${to} has nothing to compose on this target yet.`,
  notTried: 'Not tried yet',
  result: {
    fails: { label: 'Fails', tone: 'danger' },
    ready: { label: 'Ready', tone: 'success' },
    'contract fails': (contracts: number) => ({
      label: `${count(contracts, 'contract fails', 'contracts fail')}`,
      tone: 'danger' as const,
    }),
    'nothing to compose': { label: 'No schema yet', tone: 'neutral' },
    'not tried': { label: 'Not tried', tone: 'neutral' },
    running: { label: 'Running', tone: 'neutral' },
  } as const,
  heads: {
    fails: ({ target, to, errors, due }: ReportWords) => ({
      title: `${target} doesn’t compose on ${to}.`,
      lede: `${count(errors, 'error', 'errors')} to fix${by(due)}.`,
    }),
    'output changes': ({ target, from, to, contracts }: ReportWords) => ({
      title: `${target} composes on ${to}, and ${count(contracts.length, 'contract', 'contracts')} changed.`,
      lede: `${contracts.join(', ')} differs from ${from}. Review the changes before you move.`,
    }),
    ready: ({ target, from, to }: ReportWords) => ({
      title: `${target} composes on ${to}, and nothing changed.`,
      lede: `Clients and the gateway see the same schema as on ${from}.`,
    }),
    'supergraph changed': ({ target, to }: ReportWords) => ({
      title: `${target} composes on ${to}, but its supergraph is different.`,
      lede: 'Clients see the same schema. Review how the gateway could be affected before you move.',
    }),
    'contract fails': ({ target, to, contracts, due }: ReportWords) => ({
      title: `${target} composes on ${to}, but ${count(contracts.length, 'contract doesn’t', 'contracts don’t')}.`,
      lede: `${contracts.join(', ')} ${contracts.length === 1 ? 'keeps its' : 'keep their'} last supergraph${due ? ` from ${due}` : ''}, and checks on ${target} fail until it’s fixed.`,
    }),
    'nothing to compose': ({ target }: ReportWords) => ({
      title: `${target} has no schema to compose.`,
      lede: `Publish a schema to ${target}, and the report runs on it.`,
    }),
    'not tried': ({ target, to }: ReportWords) => ({
      title: `${target} hasn’t been tried on ${to}.`,
      lede: 'Run the report to see whether it composes and what would change.',
    }),
    running: ({ target, to }: ReportWords) => ({
      title: `Composing ${target} on ${to}.`,
      lede: upgradeReportHeads.running.lede,
    }),
  },
  /** About this report, as Figma lists it. */
  facts: (
    result: { label: string; tone: Tone },
    target: string,
    version: string | undefined,
    versions: readonly [string, string],
    build: string,
    took?: string,
  ): FactEntry[] => [
    { label: 'Result', value: result.label, kind: 'status', tone: result.tone },
    { label: 'Target', value: target },
    { label: 'Version', value: version ?? 'None', kind: version ? 'code' : 'text' },
    { label: 'Now', value: versions[0] },
    { label: 'Compared with', value: versions[1] },
    { label: 'Build', value: build, kind: 'code' },
    ...(took ? [{ label: 'Took', value: took, kind: 'code' } as const] : []),
  ],
};
