/** Example content for the History screens. Not shipped. */
import type { FactEntry } from '@graphql-hive/honeycomb-primitives';
import type { FileChange } from '../components/blocks/history/file-changes';
import type { SubgraphPickerEntry } from '../components/blocks/history/subgraph-picker';
import type { VersionSubgraphRow } from '../components/blocks/history/version-subgraphs';
import type { VersionRow, VersionsBlockLabels } from '../components/blocks/history/versions-block';
import type { StatGroupEntry } from '../components/blocks/stat-group/stat-group';
import type { CompositionError } from '../components/data/composition-errors/composition-errors';
import type { SchemaChange } from '../components/data/schema-changes/schema-changes';
import type { TableLabel, TableStatus } from '../components/data/table/table';
import type { FilterOption } from '../components/filters/filter-panel/filter-panel';
import type { CheckGraph } from '../components/navigation/check-graph-menu/check-graph-menu';
import { plural } from './labels';
import type { SchemaProject } from './schema';

const live: TableStatus = { tone: 'success', label: 'Live' };
const composes: TableStatus = { tone: 'neutral', label: 'Composes' };
const notComposed: TableStatus = { tone: 'danger', label: 'Didn’t compose' };
const contractFailed: TableStatus = { tone: 'warning', label: 'Contract failed' };
const valid: TableStatus = { tone: 'neutral', label: 'Valid' };
const notValid: TableStatus = { tone: 'danger', label: 'Not valid' };

const subgraph = (label: string): TableLabel => ({ label, icon: 'package' });
const published = (...names: string[]) => ({ kind: 'Published', labels: names.map(subgraph) });
const promoted = (from: string) => ({ kind: 'Promoted from', labels: [{ label: from }] });

type Row = Omit<VersionRow, 'href' | 'render'> & {
  /** The subgraphs the version touched, for the Subgraph filter. */
  subgraphs: readonly string[];
  /** Whether the schema changed, for Only with changes. */
  changed: boolean;
};

const row = (
  version: string,
  status: TableStatus,
  changes: string,
  origin: Row['origin'],
  author: string,
  commit: string | undefined,
  when: string,
  changed = true,
): Row => ({
  id: version,
  version,
  status,
  changes,
  origin,
  author,
  commit,
  when,
  changed,
  subgraphs: origin.kind === 'Promoted from' ? [] : (origin.labels ?? []).map(label => label.label),
});

/** The versions of `storefront-api / production`, newest first. */
export const historyRows: Row[] = [
  row('8f3a2c1', live, '4 safe changes', published('users'), 'Nadia', 'd91b7c4', 'Today 14:02'),
  row(
    'c40de71',
    composes,
    '1 dangerous change',
    published('products'),
    'Alex',
    '71e0a5b',
    'Today 09:15',
  ),
  row('3b9e0d2', notComposed, '3 errors', published('inventory'), 'Tomas', 'b19c3fe', 'Yesterday'),
  row(
    'e27c518',
    composes,
    '2 safe changes',
    promoted('staging@5d07af2'),
    'Alex',
    undefined,
    'Yesterday',
  ),
  row(
    '5b1f8aa',
    composes,
    '1 breaking change with no usage',
    published('reviews'),
    'Mira',
    '0fa3d17',
    '19 Nov',
  ),
  row(
    '97d4e6c',
    composes,
    'No schema changes',
    published('orders'),
    'renovate',
    'c8815de',
    '19 Nov',
    false,
  ),
  row(
    '1ac03f9',
    composes,
    '14 breaking changes, 2 in use',
    { kind: 'Removed', labels: [subgraph('loyalty')] },
    'Kim',
    undefined,
    '18 Nov',
  ),
  row(
    'b6f27e0',
    contractFailed,
    '6 safe changes',
    published('products', 'inventory'),
    'Tomas',
    '40b2c6a',
    '18 Nov',
  ),
  row('0d8e5a3', composes, '12 safe changes', published('payments'), 'Kim', '9d3f7e1', '17 Nov'),
  row(
    'f41b9c7',
    composes,
    'First version that composes',
    published('users'),
    'Nadia',
    '2e6a0bd',
    '12 Nov',
  ),
];

/** The publish that didn't compose, on top of the list while 8f3a2c1 stays live. */
export const historyFailedRow: Row = row(
  '6e5c0b8',
  notComposed,
  '3 errors',
  published('inventory'),
  'Tomas',
  'a7740e2',
  '6 min ago',
);

/** Older versions, for Load more. */
export const historyOlderRows: Row[] = [
  row('a3c7d10', composes, '2 safe changes', published('orders'), 'Mira', '6b0e2f4', '11 Nov'),
  row('7e19b42', composes, '5 safe changes', published('products'), 'Alex', 'd27a9c1', '10 Nov'),
  row('2d6f0c9', notComposed, '1 error', published('users'), 'Nadia', '94c1e7a', '10 Nov'),
];

/** A Monolith target's versions: no subgraphs, and a version is valid or not. */
export const historyMonolithRows: Row[] = [
  row('2c7b914', live, '3 safe changes', { kind: 'Published' }, 'Nadia', '5f02ad9', 'Yesterday'),
  row('a90e1d6', valid, '1 dangerous change', { kind: 'Published' }, 'Mira', 'e1b64c0', '21 Nov'),
  row('4d35fb2', notValid, '1 error', { kind: 'Published' }, 'Mira', '77a09d3', '21 Nov'),
  row(
    'c18e07a',
    valid,
    '2 safe changes',
    promoted('staging@90bd3e1'),
    'Nadia',
    undefined,
    '19 Nov',
  ),
  row('08f6b3d', valid, 'First valid version', { kind: 'Published' }, 'Nadia', '1c5e8f4', '12 Nov'),
];

export const historyLiveStats: Record<'federation' | 'monolith', StatGroupEntry[]> = {
  federation: [
    { label: 'Version', value: '8f3a2c1', caption: '4 safe changes' },
    { label: 'Since', value: 'Today 14:02', caption: 'published by Nadia' },
    { label: 'Subgraphs', value: '14', caption: '1 updated' },
    { label: 'Contracts', value: '3', caption: 'all compose' },
    { label: 'Composed with', value: 'Composition 1', caption: '0.27.1' },
  ],
  monolith: [
    { label: 'Version', value: '2c7b914', caption: '3 safe changes' },
    { label: 'Since', value: 'Yesterday 16:20', caption: 'published by Nadia' },
    { label: 'Commit', value: '5f02ad9', caption: 'acme/storefront' },
  ],
};

export const historySubgraphOptions: FilterOption[] = [
  { value: 'all', label: 'All subgraphs' },
  ...['inventory', 'orders', 'payments', 'products', 'reviews', 'users'].map(name => ({
    value: name,
    label: name,
  })),
];

export const versionsBlockLabels: VersionsBlockLabels = {
  title: 'Versions',
  columns: {
    version: 'Version',
    status: 'Status',
    changes: 'What changed',
    origin: 'Origin',
    author: 'Author',
    commit: 'Commit',
    when: 'When',
  },
  error: 'The versions couldn’t be loaded. Nothing was changed.',
  retry: 'Retry',
  loadMore: 'Load more',
};

/** The wording of Figma's History page. */
export const history = {
  docs: { children: 'How versions work', href: 'https://example.com/docs/schema-versions' },
  heads: {
    federation: {
      title: '8f3a2c1 has been live since 14:02.',
      lede: 'Every publish, promotion and removal makes a version. Gateways get the newest one that composes.',
    },
    failed: {
      title: '8f3a2c1 is still live.',
      lede: 'Every publish, promotion and removal makes a version. Gateways get the newest one that composes.',
    },
    monolith: {
      title: '2c7b914 has been live since yesterday.',
      lede: 'Every publish and promotion makes a version. Clients get the newest valid one.',
    },
    loading: {
      title: 'Loading versions…',
      lede: 'Every publish, promotion and removal makes a version. Gateways get the newest one that composes.',
    },
    // Figma draws no failed load: the headline is made from the versions that didn't arrive.
    couldntLoad: { title: 'History', lede: undefined },
    liveSince: (version: string, since: string) => `${version} has been live since ${since}.`,
    stillLive: (version: string) => `${version} is still live.`,
    noneLive: 'No version composes yet.',
  },
  latestFailedFor: (author: string, what: string, when: string, errors: string, live?: string) =>
    `${author} published ${what} ${when}, with ${errors}.${live ? ` Gateways still get ${live}.` : ''}`,
  commandFor: (kind: 'federation' | 'monolith', place: string) =>
    kind === 'federation'
      ? `hive schema:publish --service <service-name> --url <url> --target "${place}" <path/schema.graphql>`
      : `hive schema:publish --target "${place}" <path/schema.graphql>`,
  latestFailed: {
    lead: 'The latest publish didn’t compose.',
    text: 'Tomas published inventory 6 min ago, with 3 errors. Gateways still get 8f3a2c1.',
    action: 'See errors',
  },
  liveNow: { title: 'Live now', link: 'Open version' },
  filters: {
    subgraph: 'Subgraph',
    search: 'Find a subgraph',
    empty: 'No subgraph matches.',
    onlyChanges: 'Only with changes',
  },
  showing: {
    latest: (count: number) => `Showing the latest ${count}`,
    all: (count: number) => `Showing all ${count}`,
  },
  nothingMatches: { message: 'No versions match these filters.', action: 'Clear filters' },
  empty: {
    title: 'No versions yet',
    federation:
      'Publish a schema from CI or your terminal. Each publish makes a version, and gateways get the newest one that composes.',
    monolith:
      'Publish a schema from CI or your terminal. Each publish makes a version, and clients get the newest valid one.',
    fileName: 'Terminal',
    copy: 'Copy',
    copied: 'Copied',
    command: {
      federation:
        'hive schema:publish --service <service-name> --url <url> --target "acme/storefront-api/production" <path/schema.graphql>',
      monolith:
        'hive schema:publish --target "acme/storefront-api/production" <path/schema.graphql>',
    },
  },
};

const neutral = 'neutral' as const;
const graph = (id: string, reason: string, result: CheckGraph['result']): CheckGraph => ({
  id,
  name: id === 'default' ? 'Default graph' : id,
  reason,
  result,
});
const graphComposes = { tone: neutral, label: 'Composes' };
const graphFailed = { tone: 'danger' as const, label: 'Didn’t compose' };

const counts = (
  breaking: [string, string],
  dangerous: [string, string],
  safe: [string, string],
  subgraphs?: [string, string],
): StatGroupEntry[] => [
  { label: 'Breaking changes', value: breaking[0], caption: breaking[1] },
  { label: 'Dangerous changes', value: dangerous[0], caption: dangerous[1] },
  { label: 'Safe changes', value: safe[0], caption: safe[1] },
  ...(subgraphs ? [{ label: 'Subgraphs', value: subgraphs[0], caption: subgraphs[1] }] : []),
];

const none: [string, string] = ['0', 'none'];
const updated: TableStatus = { tone: 'info', label: 'Updated' };
const composition: FactEntry = { label: 'Composed with', value: 'Composition 1 · 0.27.1' };
const unchangedContract = (name: string): FactEntry => ({
  label: name,
  value: 'No changes',
  kind: 'status',
  tone: 'neutral',
});
const changedContract = (name: string): FactEntry => ({
  label: name,
  value: 'Changed',
  kind: 'status',
  tone: 'success',
});
const origin = (value: string, icon = true): FactEntry => ({
  label: 'Origin',
  value,
  kind: 'label',
  ...(icon ? { icon: 'package' as const } : {}),
});
const code = (label: string, value: string): FactEntry => ({ label, value, kind: 'code' });

export type VersionChangeGroup = {
  label: string;
  count: number;
  /** Beside the count: the days the usage is from. */
  meta?: string;
  changes: readonly SchemaChange[];
};

export type VersionScene = {
  id: string;
  head: { title: string; lede: string };
  banner?: { lead: string; text: string; action: string };
  /** A version that didn't compose can't be promoted. */
  composed: boolean;
  live?: boolean;
  /** The version before, which the diffs compare with. None for the first version. */
  compared?: string;
  graphs: { defaultGraph: CheckGraph; contracts: CheckGraph[] };
  stats?: StatGroupEntry[];
  /** In place of the stats, for a version with nothing before it. */
  message?: string;
  groups: readonly VersionChangeGroup[];
  errors?: readonly CompositionError[];
  subgraphs: readonly VersionSubgraphRow[];
  subgraphsNote?: string;
  facts: readonly FactEntry[];
  contracts?: readonly FactEntry[];
  check?: { text: string; link: string };
  fileChanges: readonly FileChange[];
};

const safe = { tone: 'success' as const, label: 'Safe' };
const breaking = { tone: 'danger' as const, label: 'Breaking' };

const userChanges: FileChange[] = [
  { coordinate: 'User', status: safe },
  { coordinate: 'User.avatarUrl', status: safe },
  { coordinate: 'User.pronouns', status: safe },
  { coordinate: 'User.lastSeenAt', status: safe },
];

const allContracts = (reason: string): CheckGraph[] =>
  ['public-api', 'partner', 'internal'].map(name => graph(name, reason, graphComposes));

/** Every state Figma draws of a version's page, by the `state` control's values. */
export const versionScenes = {
  live: {
    id: '8f3a2c1',
    head: {
      title: 'Live. Four safe changes from users.',
      lede: 'Nadia published the users subgraph today at 14:02. Gateways have had this version since.',
    },
    composed: true,
    live: true,
    compared: 'c40de71',
    graphs: {
      defaultGraph: graph('default', '4 safe changes', graphComposes),
      contracts: [
        graph('public-api', '3 safe changes', graphComposes),
        graph('partner', 'No changes', graphComposes),
        graph('internal', '1 safe change', graphComposes),
      ],
    },
    stats: counts(none, none, ['4', '2 kinds'], ['14', '1 updated']),
    groups: [
      {
        label: 'Safe changes',
        count: 4,
        changes: [
          { coordinate: '3', change: 'Fields added' },
          { coordinate: '1', change: 'Description changed' },
        ],
      },
    ],
    subgraphs: [
      { name: 'users', change: updated, version: 'c19e44d → 8b0f2a7', changes: '4 changes' },
    ],
    subgraphsNote: '13 subgraphs didn’t change.',
    facts: [
      { label: 'Status', value: 'Live', kind: 'status', tone: 'success' },
      origin('users@8b0f2a7'),
      { label: 'Author', value: 'Nadia' },
      code('Commit', 'd91b7c4'),
      { label: 'Repository', value: 'acme/api' },
      code('Compared with', 'c40de71'),
      composition,
      { label: 'Published', value: 'Today 14:02' },
    ],
    contracts: [
      changedContract('public-api'),
      unchangedContract('partner'),
      changedContract('internal'),
    ],
    check: {
      text: 'The check for commit d91b7c4 passed at 13:48, with the same four changes.',
      link: 'Open check',
    },
    fileChanges: userChanges,
  },
  'subgraph removed': {
    id: '1ac03f9',
    head: {
      title: 'Removed loyalty. Two changes reached live clients.',
      lede: 'Kim removed the loyalty subgraph on 18 Nov. Fourteen breaking changes, two of them in use.',
    },
    composed: true,
    compared: 'b6f27e0',
    graphs: {
      defaultGraph: graph('default', '14 breaking changes', graphComposes),
      contracts: [
        graph('public-api', '3 breaking changes', graphComposes),
        graph('partner', '1 breaking change', graphComposes),
        graph('internal', '10 breaking changes', graphComposes),
      ],
    },
    stats: counts(['14', '2 in use'], none, none, ['14', '1 removed']),
    groups: [
      {
        label: 'Breaking changes',
        count: 14,
        meta: 'usage from 12 to 18 Nov',
        changes: [
          { coordinate: 'User.loyaltyPoints', change: 'Field removed', usage: '9.7K requests' },
          { coordinate: 'Query.rewards', change: 'Field removed', usage: '44.8K requests' },
          { coordinate: '12', change: 'Fields removed', usage: 'no usage' },
        ],
      },
    ],
    subgraphs: [
      {
        name: 'loyalty',
        change: { tone: 'danger', label: 'Removed' },
        version: '5c77e01',
        changes: 'all types removed',
      },
    ],
    subgraphsNote: '14 subgraphs didn’t change.',
    facts: [
      { label: 'Status', value: 'Composes', kind: 'status', tone: 'neutral' },
      origin('loyalty'),
      { label: 'Author', value: 'Kim' },
      code('Compared with', 'b6f27e0'),
      composition,
      { label: 'Removed', value: '18 Nov 11:20' },
    ],
    contracts: [
      { label: 'public-api', value: '3 breaking', kind: 'status', tone: 'danger' },
      { label: 'partner', value: '1 breaking', kind: 'status', tone: 'danger' },
      changedContract('internal'),
    ],
    fileChanges: [
      { coordinate: 'User.loyaltyPoints', status: breaking },
      { coordinate: 'Query.rewards', status: breaking },
      { coordinate: 'Reward', status: breaking },
    ],
  },
  promoted: {
    id: 'e27c518',
    head: {
      title: 'Promoted from staging. Two safe changes.',
      lede: 'Alex promoted staging’s 5d07af2 yesterday at 17:31. The supergraph is staging’s, as it was.',
    },
    composed: true,
    compared: '5b1f8aa',
    graphs: {
      defaultGraph: graph('default', '2 safe changes', graphComposes),
      contracts: allContracts('No changes'),
    },
    stats: counts(none, none, ['2', '1 kind'], ['14', '2 updated']),
    groups: [
      { label: 'Safe changes', count: 2, changes: [{ coordinate: '2', change: 'Fields added' }] },
    ],
    subgraphs: [
      { name: 'orders', change: updated, version: 'e0a4c12 → 77f9b03', changes: '1 change' },
      { name: 'payments', change: updated, version: '4d1c8e6 → a3305fe', changes: '1 change' },
    ],
    subgraphsNote: '12 subgraphs didn’t change.',
    facts: [
      { label: 'Status', value: 'Composes', kind: 'status', tone: 'neutral' },
      origin('staging@5d07af2', false),
      { label: 'Author', value: 'Alex' },
      code('Compared with', '5b1f8aa'),
      composition,
      { label: 'Promoted', value: 'Yesterday 17:31' },
    ],
    contracts: ['public-api', 'partner', 'internal'].map(unchangedContract),
    fileChanges: [
      { coordinate: 'Order.trackingUrl', status: safe },
      { coordinate: 'Payment.receiptUrl', status: safe },
    ],
  },
  'didn’t compose': {
    id: '6e5c0b8',
    head: {
      title: 'Didn’t compose. 8f3a2c1 is still live.',
      lede: 'Tomas published the inventory subgraph 6 min ago. It isn’t served, and publishing a fix makes a new version.',
    },
    composed: false,
    compared: '8f3a2c1',
    graphs: {
      defaultGraph: graph('default', '3 errors', graphFailed),
      contracts: [],
    },
    groups: [],
    errors: [
      {
        code: 'INVALID_FIELD_SHARING',
        message:
          'Product.name is defined in products and inventory, but products doesn’t mark it @shareable.',
      },
      {
        code: 'REQUIRED_ARGUMENT_MISSING',
        message: 'Query.product(id:) is required in some subgraphs but missing in others.',
      },
      {
        code: 'FIELD_TYPE_MISMATCH',
        message: 'Product.price has type Money in products and Float in inventory.',
      },
    ],
    subgraphs: [
      { name: 'inventory', change: updated, version: '9e2c5a0 → 1f4d7b9', changes: '3 changes' },
    ],
    facts: [
      { label: 'Status', value: 'Didn’t compose', kind: 'status', tone: 'danger' },
      origin('inventory@1f4d7b9'),
      { label: 'Author', value: 'Tomas' },
      code('Commit', 'a7740e2'),
      { label: 'Repository', value: 'acme/api' },
      composition,
      { label: 'Published', value: 'Today 15:40' },
    ],
    fileChanges: [],
  },
  'contract failed': {
    id: 'b6f27e0',
    head: {
      title: 'Composed, but one contract didn’t.',
      lede: 'Tomas published products and inventory on 18 Nov. public-api stayed on the version before.',
    },
    banner: {
      lead: 'public-api didn’t compose.',
      text: '2 errors. Its gateways still get the version before.',
      action: 'See errors',
    },
    composed: true,
    compared: '0d8e5a3',
    graphs: {
      defaultGraph: graph('default', '6 safe changes', graphComposes),
      contracts: [
        graph('public-api', '2 errors', graphFailed),
        graph('partner', 'No changes', graphComposes),
        graph('internal', '6 safe changes', graphComposes),
      ],
    },
    stats: counts(none, none, ['6', '2 kinds'], ['15', '2 updated']),
    groups: [
      {
        label: 'Safe changes',
        count: 6,
        changes: [
          { coordinate: '5', change: 'Fields added' },
          { coordinate: '1', change: 'Description changed' },
        ],
      },
    ],
    subgraphs: [
      { name: 'products', change: updated, version: '0c4e8d2 → 6a91f3b', changes: '4 changes' },
      { name: 'inventory', change: updated, version: '7b3d1e5 → 9e2c5a0', changes: '2 changes' },
    ],
    subgraphsNote: '13 subgraphs didn’t change.',
    facts: [
      { label: 'Status', value: '1 contract failed', kind: 'status', tone: 'warning' },
      origin('products'),
      { label: 'Author', value: 'Tomas' },
      code('Commit', '40b2c6a'),
      { label: 'Repository', value: 'acme/api' },
      code('Compared with', '0d8e5a3'),
      composition,
      { label: 'Published', value: '18 Nov 09:02' },
    ],
    contracts: [
      { label: 'public-api', value: 'Didn’t compose', kind: 'status', tone: 'danger' },
      unchangedContract('partner'),
      changedContract('internal'),
    ],
    fileChanges: [
      { coordinate: 'Product', status: safe },
      { coordinate: 'Product.weight', status: safe },
      { coordinate: 'Product.dimensions', status: safe },
      { coordinate: 'StockLevel.reserved', status: safe },
    ],
  },
  'first that composes': {
    id: 'f41b9c7',
    head: {
      title: 'The first version that composes.',
      lede: 'Nadia published the users subgraph on 12 Nov. There was nothing to compare it with.',
    },
    composed: true,
    graphs: {
      defaultGraph: graph('default', 'First version', graphComposes),
      contracts: [],
    },
    message:
      'Changes show from the next version on. Subgraphs, API schema and Supergraph show this one in full.',
    groups: [],
    subgraphs: [],
    facts: [
      { label: 'Status', value: 'Composes', kind: 'status', tone: 'neutral' },
      origin('users@2f60b9d'),
      { label: 'Author', value: 'Nadia' },
      code('Commit', '2e6a0bd'),
      composition,
      { label: 'Published', value: '12 Nov 10:05' },
    ],
    fileChanges: [],
  },
  'no schema changes': {
    id: '97d4e6c',
    head: {
      title: 'No schema changes.',
      lede: 'renovate published the orders subgraph on 19 Nov. What clients see is the same as in 1ac03f9.',
    },
    composed: true,
    compared: '1ac03f9',
    graphs: {
      defaultGraph: graph('default', 'No changes', graphComposes),
      contracts: allContracts('No changes'),
    },
    stats: counts(none, none, none, ['14', '1 updated']),
    groups: [],
    subgraphs: [
      {
        name: 'orders',
        change: updated,
        version: 'b92d7f0 → e0a4c12',
        changes: 'service URL changed',
      },
    ],
    subgraphsNote: '13 subgraphs didn’t change.',
    facts: [
      { label: 'Status', value: 'Composes', kind: 'status', tone: 'neutral' },
      origin('orders@e0a4c12'),
      { label: 'Author', value: 'renovate' },
      code('Commit', 'c8815de'),
      code('Compared with', '1ac03f9'),
      composition,
      { label: 'Published', value: '19 Nov 04:12' },
    ],
    contracts: ['public-api', 'partner', 'internal'].map(unchangedContract),
    fileChanges: [],
  },
} satisfies Record<string, VersionScene>;

export type VersionSceneName = keyof typeof versionScenes;

/** A Monolith target's live version: no graphs, no subgraphs, no contracts. */
export const versionMonolithScene: VersionScene = {
  id: '2c7b914',
  head: {
    title: 'Live. Three safe changes.',
    lede: 'Nadia published the schema yesterday at 16:20. Clients have had this version since.',
  },
  composed: true,
  live: true,
  compared: 'a90e1d6',
  graphs: { defaultGraph: graph('default', '3 safe changes', graphComposes), contracts: [] },
  stats: counts(none, none, ['3', '1 kind']),
  groups: [
    { label: 'Safe changes', count: 3, changes: [{ coordinate: '3', change: 'Fields added' }] },
  ],
  subgraphs: [],
  facts: [
    { label: 'Status', value: 'Live', kind: 'status', tone: 'success' },
    { label: 'Author', value: 'Nadia' },
    code('Commit', '5f02ad9'),
    { label: 'Repository', value: 'acme/storefront' },
    code('Compared with', 'a90e1d6'),
    { label: 'Published', value: 'Yesterday 16:20' },
  ],
  fileChanges: userChanges.slice(0, 4),
};

/** The page each version in the list opens. One Figma doesn't draw opens the live version's page. */
export const versionSceneOf = (id: string): VersionSceneName =>
  (Object.keys(versionScenes) as VersionSceneName[]).find(name => versionScenes[name].id === id) ??
  (id === '3b9e0d2' ? 'didn’t compose' : 'live');

const allSubgraphs = [
  'cart',
  'catalog',
  'checkout',
  'inventory',
  'orders',
  'payments',
  'pricing',
  'products',
  'promotions',
  'reviews',
  'search',
  'shipping',
  'users',
  'wishlist',
];

/** The picker's two lists for a version: the subgraphs it changed, then the rest. */
export function versionSubgraphLists(scene: Pick<VersionScene, 'subgraphs'>): {
  changed: SubgraphPickerEntry[];
  unchanged: SubgraphPickerEntry[];
} {
  const changed = scene.subgraphs.map(entry => ({
    id: entry.name,
    name: entry.name,
    tag: entry.change.label,
  }));
  const touched = new Set(scene.subgraphs.map(entry => entry.name));
  return {
    changed,
    unchanged: allSubgraphs.filter(name => !touched.has(name)).map(name => ({ id: name, name })),
  };
}

/** A subgraph's own version in a version, for one the version didn't change. */
export const subgraphVersion = (name: string) =>
  ({ catalog: '3d80b16', inventory: '9e2c5a0', orders: 'e0a4c12', payments: 'a3305fe' })[name] ??
  `${(name.length * 7919).toString(16).padStart(4, '0')}c1e`.slice(0, 7);

const usersSdl = (after: boolean, federation: boolean) => `type Query {
  me: User
  user(id: ID!): User
}

type User${federation ? ' @key(fields: "id")' : ''} {
  id: ID!
  """
  ${after ? 'The name shown on reviews and orders.' : 'The name shown on reviews.'}
  """
  displayName: String!
  email: String!${
    after
      ? `
  avatarUrl: String
  pronouns: String
  lastSeenAt: DateTime`
      : ''
  }
  createdAt: DateTime!
}

scalar DateTime`;

const apiSdl = (after: boolean) => `${usersSdl(after, false)}

type Product {
  id: ID!
  name: String!
  price: Money
  reviews: [Review!]!
}

type Review {
  id: ID!
  author: User!
  rating: Int!
  body: String
}

scalar Money`;

const supergraphSdl = (after: boolean) => `schema
  @link(url: "https://specs.apollo.dev/link/v1.0")
  @link(url: "https://specs.apollo.dev/join/v0.3", for: EXECUTION) {
  query: Query
}

enum join__Graph {
  PRODUCTS @join__graph(name: "products", url: "https://products.example.com/graphql")
  REVIEWS @join__graph(name: "reviews", url: "https://reviews.example.com/graphql")
  USERS @join__graph(name: "users", url: "https://users.example.com/graphql")
}

type Query @join__type(graph: USERS) {
  me: User
  user(id: ID!): User
}

type User @join__type(graph: USERS, key: "id") @join__type(graph: REVIEWS, key: "id") {
  id: ID!
  """
  ${after ? 'The name shown on reviews and orders.' : 'The name shown on reviews.'}
  """
  displayName: String! @join__field(graph: USERS)
  email: String! @join__field(graph: USERS)${
    after
      ? `
  avatarUrl: String @join__field(graph: USERS)
  pronouns: String @join__field(graph: USERS)
  lastSeenAt: DateTime @join__field(graph: USERS)`
      : ''
  }
  createdAt: DateTime! @join__field(graph: USERS)
}

type Product @join__type(graph: PRODUCTS, key: "id") {
  id: ID!
  name: String!
  price: Money
}

scalar DateTime @join__type(graph: USERS)

scalar Money @join__type(graph: PRODUCTS)`;

/** The SDL a version's schema tabs compare. Every version shows the same text. */
export const versionSdl = {
  subgraph: { before: usersSdl(false, true), after: usersSdl(true, true) },
  api: { before: apiSdl(false), after: apiSdl(true) },
  supergraph: { before: supergraphSdl(false), after: supergraphSdl(true) },
};

export const versionTabs = (project: SchemaProject) =>
  project === 'monolith'
    ? [
        { value: 'changes', label: 'Changes' },
        { value: 'api', label: 'Schema' },
      ]
    : [
        { value: 'changes', label: 'Changes' },
        { value: 'subgraphs', label: 'Subgraphs' },
        { value: 'api', label: 'API schema' },
        ...(project === 'federation' ? [{ value: 'supergraph', label: 'Supergraph' }] : []),
      ];

export type VersionTab = 'changes' | 'subgraphs' | 'api' | 'supergraph';

/** The targets a version can be promoted to, with what each serves now. */
export const promoteTargets = [
  { value: 'production', serves: '8f3a2c1', composition: '0.27.1' },
  { value: 'staging', serves: '5d07af2', composition: '0.27.1' },
  { value: 'development', serves: 'c90b1ee', composition: '0.27.1' },
];

/** The wording of Figma's Version page. */
export const version = {
  back: 'All versions',
  overline: (id?: string) => (id ? `Version · ${id}` : 'Version'),
  promote: 'Promote',
  cantPromote: {
    title: 'This version can’t be promoted',
    text: 'It didn’t compose, so gateways would keep the version they have.',
  },
  tabs: 'View',
  whatChanged: 'What changed',
  changesLoading: 'Changes',
  errors: 'Composition errors',
  about: 'About this version',
  contracts: 'Contracts',
  checked: 'Checked before',
  subgraphs: {
    title: 'Subgraphs',
    columns: { subgraph: 'Subgraph', change: 'Change', version: 'Version', changes: 'Changes' },
  },
  picker: {
    title: 'Subgraphs',
    search: 'Find a subgraph',
    clear: 'Clear',
    empty: 'No subgraph matches.',
    unchanged: (count: number) => `${count} unchanged`,
  },
  fileChanges: { title: 'Changes in this file' },
  diff: {
    labels: {
      view: 'View',
      diff: 'Diff',
      full: 'Full schema',
      tooLarge: 'These schemas are too large to compare here. Download them instead.',
    },
    download: 'Download',
    summary: ({ added, removed }: { added: number; removed: number }) =>
      added + removed === 0 ? 'no changes in this version' : `${added} added, ${removed} removed`,
  },
  // Figma draws no schema tabs for a version that didn't compose.
  notComposed: 'This version didn’t compose, so it has no schema of its own to show.',
  // Figma draws no failed load.
  failed: 'This version couldn’t be loaded. Nothing was changed.',
  retry: 'Retry',
  notFound: {
    title: 'This version can’t be found.',
    lede: 'The link may be for another target, or the version may no longer exist.',
  },
  promoteForm: {
    title: (id: string) => `Promote ${id}`,
    description: (here: boolean) =>
      `Copies this version into ${here ? 'a' : 'another'} target as a new version, supergraph included. Run it in a terminal or in CI.`,
    target: 'Promote to',
    command: 'Command',
    copy: 'Copy',
    copied: 'Copied',
    alreadyLive: 'Already live',
    serves: (id: string) => `Serves ${id}`,
    help: (id: string, composition: string) => `Serves ${id}, composed with ${composition}.`,
    rollsBack: (id: string) => `This target. Promoting here rolls it back from ${id}.`,
    notice: (target: string, theirs: string, ours: string) =>
      `${target} composes with ${theirs}. This supergraph was composed with ${ours} and is copied as it is; ${target}’s contracts compose with ${theirs}.`,
    contracts: (target: string) => `Contracts compose again, with ${target}’s filters. `,
    token: (target: string) =>
      `The command needs an access token that can promote schema versions to ${target}.`,
    lines: (id: string, target: string) => [
      'hive schema:promote \\',
      `  --version ${id}e-5b7d-4c0a-9e21-6d4f0b8a7c35 \\`,
      `  --to "acme/storefront-api/${target}"`,
    ],
  },
};

/** The sentences of a version nectar answers, made from its names and counts. */
export const versionWords = {
  statuses: { live: 'Live', composes: 'Composes', didnt: 'Didn’t compose' },
  when: {
    at: (day: string, time: string) => `${day.toLowerCase()} at ${time}`,
    on: (date: string) => `on ${date}`,
  },
  subgraph: {
    removed: 'Removed',
    added: 'Added',
    updated: 'Updated',
    allRemoved: 'all types removed',
    isNew: 'new subgraph',
    same: 'no schema changes',
    changed: 'schema changed',
    changes: (count: number) => plural(count, 'change'),
    moved: (before: string, after: string) => `${before} → ${after}`,
  },
  titles: {
    didnt: (serving?: string) =>
      serving ? `Didn’t compose. ${serving} is still live.` : 'Didn’t compose.',
    first: (monolith: boolean) => `The first version that ${monolith ? 'is valid' : 'composes'}.`,
    removed: (names: readonly string[], changes: string) =>
      `Removed ${names.join(' and ')}. ${changes}.`,
    none: 'No schema changes.',
    changed: (changes: string, live: boolean, published: readonly string[]) =>
      `${live ? 'Live. ' : ''}${changes}${
        published.length > 0 ? ` from ${published.join(' and ')}` : ''
      }.`,
  },
  ledes: {
    what: (monolith: boolean, published: readonly string[]) =>
      monolith ? 'schema' : `${published.join(' and ') || 'a'} subgraph`,
    removed: (author: string, names: readonly string[], when: string) =>
      `${author} removed the ${names.join(' and ')} subgraph ${when}.`,
    promoted: (author: string, target: string, id: string, when: string) =>
      `${author} promoted ${target}’s ${id} ${when}.`,
    published: (author: string, what: string, when: string) =>
      `${author} published the ${what} ${when}.`,
    notServed: 'It isn’t served, and publishing a fix makes a new version.',
    nothingBefore: 'There was nothing to compare it with.',
    since: (monolith: boolean) =>
      `${monolith ? 'Clients' : 'Gateways'} have had this version since.`,
    same: (compared: string) => `What clients see is the same as in ${compared}.`,
  },
  stats: {
    breaking: 'Breaking changes',
    dangerous: 'Dangerous changes',
    safe: 'Safe changes',
    subgraphs: 'Subgraphs',
    none: 'none',
    kinds: (count: number) => plural(count, 'kind'),
    removed: (count: number) => `${count} removed`,
    updated: (count: number) => `${count} updated`,
    changes: (count: number) => plural(count, 'change'),
  },
  noUsage: 'no usage',
  graphs: {
    defaultGraph: 'Default graph',
    noChanges: 'No changes',
    changed: 'Changed',
    errors: (count: number) => plural(count, 'error'),
    changes: (count: number) => plural(count, 'change'),
  },
  facts: {
    status: 'Status',
    origin: 'Origin',
    originOf: (subgraph: string, commit?: string) => (commit ? `${subgraph}@${commit}` : subgraph),
    author: 'Author',
    commit: 'Commit',
    compared: 'Compared with',
    removed: 'Removed',
    published: 'Published',
  },
  firstMessage: (monolith: boolean) =>
    `Changes show from the next version on. ${
      monolith ? 'Schema shows' : 'Subgraphs, API schema and Supergraph show'
    } this one in full.`,
  unchanged: (count: number) => `${plural(count, 'subgraph')} didn’t change.`,
};

/** The words of the versions nectar lists, made from their names and counts. */
export const historyWords = {
  changes: {
    breaking: (count: number, used: number) =>
      `${plural(count, 'breaking change')}${
        used === 0 ? ' with no usage' : used < count ? `, ${used} in use` : ''
      }`,
    dangerous: (count: number) => plural(count, 'dangerous change'),
    safe: (count: number) => plural(count, 'safe change'),
    none: 'No schema changes',
    errors: (count: number) => plural(count, 'error'),
    first: (monolith: boolean) => `First ${monolith ? 'valid version' : 'version that composes'}`,
  },
  statuses: {
    live: 'Live',
    composes: 'Composes',
    valid: 'Valid',
    notComposed: 'Didn’t compose',
    notValid: 'Not valid',
    contractFailed: 'Contract failed',
  },
  origins: {
    promoted: 'Promoted from',
    published: 'Published',
    removed: 'Removed',
    from: (target: string, id: string) => `${target}@${id}`,
  },
  stats: {
    version: 'Version',
    since: 'Since',
    publishedBy: (author: string) => `published by ${author}`,
    subgraphs: 'Subgraphs',
    updated: (count: number) => `${count} updated`,
    contracts: 'Contracts',
    onTarget: 'on this target',
    none: 'none',
  },
};
