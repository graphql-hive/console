/** Example content for the Checks screens. Not shipped. */
import type { SdlMessage } from '@graphql-hive/apiary/components';
import type { FactEntry } from '@graphql-hive/honeycomb-primitives';
import type { CheckRow, ChecksBlockLabels } from '../components/blocks/checks/checks-block';
import type { FileChange } from '../components/blocks/history/file-changes';
import type { StatGroupEntry } from '../components/blocks/stat-group/stat-group';
import type { CompositionError } from '../components/data/composition-errors/composition-errors';
import type {
  SchemaChange,
  SchemaChangeDetails,
  SchemaChangesLabels,
} from '../components/data/schema-changes/schema-changes';
import type { TableStatus } from '../components/data/table/table';
import type { FilterOption } from '../components/filters/filter-panel/filter-panel';
import type { CheckGraph } from '../components/navigation/check-graph-menu/check-graph-menu';
import { capital, numberWord, plural } from './labels';

const failed = { tone: 'danger', label: 'Failed' } as const;
const approved = { tone: 'info', label: 'Approved' } as const;
const passed = { tone: 'success', label: 'Passed' } as const;

type Row = Omit<CheckRow, 'href' | 'render'> & {
  /** Whether the check found any change, for Only with changes. */
  changed: boolean;
};

const row = (
  check: string,
  result: TableStatus,
  found: string,
  subgraph: string,
  author: string,
  context: string,
  when: string,
): Row => ({
  id: check,
  check,
  result,
  found,
  subgraph,
  author,
  context,
  when,
  changed: found !== 'No changes',
});

/** The latest checks on `storefront-api / production`, newest first. */
export const checkRows: Row[] = [
  row(
    'e7b40d2',
    failed,
    '2 unapproved breaking changes, 6 safe',
    'users',
    'Nadia',
    'acme/api#412',
    '4 min ago',
  ),
  row(
    'b19c3fe',
    failed,
    'Composition failed, 3 errors',
    'products',
    'Alex',
    'acme/api#409',
    '18 min ago',
  ),
  row(
    '4d0a91c',
    approved,
    '1 breaking change, approved by Kim',
    'reviews',
    'Alex',
    'acme/api#408',
    '42 min ago',
  ),
  row('90fe12a', passed, '5 safe changes', 'users', 'Nadia', 'acme/api#412', '1 hr ago'),
  row('77c0b3d', passed, 'No changes', 'orders', 'renovate', 'acme/api#407', '1 hr ago'),
  row(
    'c52d8e0',
    failed,
    '1 policy error, 2 safe changes',
    'inventory',
    'Tomas',
    'acme/api#406',
    '2 hr ago',
  ),
  row(
    '1ab7f44',
    passed,
    '1 breaking change with no usage, 3 safe',
    'reviews',
    'Kim',
    'acme/api#405',
    '3 hr ago',
  ),
  row(
    'f03e6d9',
    failed,
    '1 unapproved breaking change',
    'orders',
    'Tomas',
    'acme/api#403',
    '3 hr ago',
  ),
  row('682bd1c', passed, '12 safe changes', 'products', 'Alex', 'acme/api#401', '5 hr ago'),
  row('d9410a7', passed, 'No changes', 'users', 'renovate', 'acme/api#400', '5 hr ago'),
  row('3e88c5b', passed, '2 safe changes', 'payments', 'Kim', 'release/2026-11', 'Yesterday'),
  row('a6f2907', passed, 'No changes', 'inventory', 'renovate', 'acme/api#399', 'Yesterday'),
  row(
    '58d3e1f',
    failed,
    'Composition failed, 1 error',
    'payments',
    'Kim',
    'release/2026-11',
    'Yesterday',
  ),
  row('0c9b742', passed, '4 safe changes', 'reviews', 'Nadia', 'acme/api#398', 'Yesterday'),
  row('e1d56a3', passed, '1 safe change', 'users', 'Nadia', 'acme/api#396', 'Yesterday'),
  row(
    '92a7f0e',
    approved,
    '3 breaking changes, approved by Nadia',
    'orders',
    'Tomas',
    'acme/api#394',
    'Yesterday',
  ),
  row('b74c1d8', passed, 'No changes', 'products', 'renovate', 'acme/api#393', 'Yesterday'),
  row('2f60e9a', passed, '8 safe changes', 'products', 'Alex', 'acme/api#391', '2 days ago'),
  row('cd38b15', passed, '1 safe change', 'payments', 'Kim', 'acme/api#390', '2 days ago'),
  row('7e91a4f', passed, 'No changes', 'users', 'renovate', 'acme/api#388', '2 days ago'),
];

/** Older checks, for Load more. */
export const checkOlderRows: Row[] = [
  row('5a0c3b9', passed, '3 safe changes', 'orders', 'Tomas', 'acme/api#386', '3 days ago'),
  row('c7e24d1', failed, '1 policy error', 'reviews', 'Kim', 'acme/api#385', '3 days ago'),
  row('19f8a60', passed, 'No changes', 'payments', 'renovate', 'acme/api#383', '3 days ago'),
  row('8d35e7c', passed, '6 safe changes', 'users', 'Nadia', 'acme/api#381', '4 days ago'),
  row('f2b90a4', passed, '2 safe changes', 'inventory', 'Alex', 'acme/api#380', '4 days ago'),
];

/** A Monolith has one schema, so no check names a subgraph. */
export const checkMonolithRows: Row[] = checkRows
  .filter(entry => !String(entry.found).startsWith('Composition'))
  .slice(0, 8)
  .map(({ subgraph: _subgraph, ...entry }) => entry);

export const checkSubgraphOptions: FilterOption[] = [
  { value: 'all', label: 'All subgraphs' },
  ...['inventory', 'orders', 'payments', 'products', 'reviews', 'users'].map(name => ({
    value: name,
    label: name,
  })),
];

const columns = {
  check: 'Check',
  result: 'Result',
  found: 'What it found',
  subgraph: 'Subgraph',
  author: 'Author',
  context: 'PR or branch',
  when: 'When',
};

export const checksBlockLabels = (monolith = false): ChecksBlockLabels => ({
  title: 'Checks',
  columns: monolith ? { ...columns, subgraph: undefined } : columns,
  error: 'The checks couldn’t be loaded. Nothing was changed.',
  retry: 'Retry',
  loadMore: 'Load more',
});

const lede =
  'A check compares a proposed schema with production before anything is published. It looks for composition errors, breaking changes and policy problems.';

/** The wording of Figma's Checks page. */
export const checks = {
  docs: { children: 'How checks work', href: 'https://example.com/docs/schema-checks' },
  heads: {
    list: { title: '5 of the last 20 checks failed. Two await approval.', lede },
    monolith: { title: '2 of the last 8 checks failed. One awaits approval.', lede },
    loading: { title: 'Loading checks…', lede },
    // Figma draws no failed load: the headline is made from the checks that didn't arrive.
    couldntLoad: { title: 'Checks', lede: undefined },
    // Figma draws one filtered headline, "No failed checks in the reviews subgraph."
    nothing: (failedOnly: boolean, subgraph?: string) =>
      `No ${failedOnly ? 'failed ' : ''}checks${subgraph ? ` in the ${subgraph} subgraph` : ' match these filters'}.`,
  },
  rules: { title: 'How checks decide', link: 'Check rules' },
  filters: {
    subgraph: 'Subgraph',
    search: 'Find a subgraph',
    empty: 'No subgraph matches.',
    onlyChanges: 'Only with changes',
    result: 'Result',
    results: [
      { value: 'all', label: 'All' },
      { value: 'failed', label: 'Failed' },
    ],
  },
  showing: {
    latest: (count: number) => `Showing the latest ${count}`,
    all: (count: number) => `Showing all ${count}`,
  },
  nothingMatches: { message: 'No checks match these filters.', action: 'Clear filters' },
  empty: {
    title: 'No checks yet',
    text: 'Run a check from CI or your terminal before you publish. Hive compares the schema with production and tells you what would break.',
    fileName: 'Terminal',
    copy: 'Copy',
    copied: 'Copied',
    commandFor: (kind: 'federation' | 'monolith', place: string) =>
      kind === 'federation'
        ? `hive schema:check --service <service-name> --url <url> --target "${place}" <path/schema.graphql>`
        : `hive schema:check --target "${place}" <path/schema.graphql>`,
    command: {
      federation:
        'hive schema:check --service <service-name> --url <url> --target "acme/storefront-api/production" <path/schema.graphql>',
      monolith: 'hive schema:check --target "acme/storefront-api/production" <path/schema.graphql>',
    },
  },
};

const graph = (id: string, reason: string, result: CheckGraph['result']): CheckGraph => ({
  id,
  name: id === 'default' ? 'Default graph' : id,
  reason,
  result,
});

const stat = (label: string, value: string, change?: string, caption?: string): StatGroupEntry => ({
  label,
  value,
  change,
  caption,
});

const code = (label: string, value: string): FactEntry => ({ label, value, kind: 'code' });
const result = (value: string, tone: 'danger' | 'success' | 'info'): FactEntry => ({
  label: 'Result',
  value,
  kind: 'status',
  tone,
});
const contract = (name: string, value = 'Passed', tone: 'danger' | 'success' = 'success') =>
  ({ label: name, value, kind: 'status', tone }) satisfies FactEntry;

const facts = (
  outcome: FactEntry,
  subgraph: string,
  author: string,
  context: string,
  commit: string,
  when: string,
): FactEntry[] => [
  outcome,
  { label: 'Subgraph', value: subgraph, kind: 'label' },
  { label: 'Author', value: author },
  { label: 'PR or branch', value: context },
  code('Commit', commit),
  code('Compared with', '8f3a2c1'),
  { label: 'Composed on', value: 'Composition 1' },
  { label: 'Checked', value: when },
];

const rule =
  '1.8M requests to production and staging, from 10 to 16 Nov. One request is enough to count a field as used.';
const usageMeta = 'usage from 10 to 16 Nov';

const fullNameDetails: SchemaChangeDetails = {
  why: 'Three operations from two clients selected this field in the last 7 days. They will fail once it is gone.',
  operations: [
    {
      hash: 'a41c',
      name: 'AccountMenu',
      seenIn: 'production, staging',
      requests: '7.9K',
      share: '0.4%',
    },
    { hash: '02be', name: 'MemberList', seenIn: 'production', requests: '1.6K', share: '0.1%' },
    { hash: '77d0', name: 'InviteDialog', seenIn: 'production', requests: '212', share: '0.0%' },
  ],
  clients: [
    { label: 'admin-app', value: '81%', share: 0.81 },
    { label: 'web', value: '19%', share: 0.19 },
  ],
  deployments: [
    { label: 'web-app 4.12.0', value: '3 of 148', share: 3 / 148 },
    { label: 'ios 2.8.0', value: '2 of 96', share: 2 / 96 },
  ],
};

// Figma draws one open row. What the other two open to is made up from their counts.
const reviewsDetails: SchemaChangeDetails = {
  why: 'Two operations from one client call this field without the argument. They will fail once it is required.',
  operations: [
    { hash: 'c93f', name: 'UserReviews', seenIn: 'production', requests: '41.2K', share: '2.3%' },
    {
      hash: '5e07',
      name: 'ProfilePage',
      seenIn: 'production, staging',
      requests: '3.6K',
      share: '0.2%',
    },
  ],
  clients: [{ label: 'web', value: '100%', share: 1 }],
};
const handleDetails: SchemaChangeDetails = {
  why: 'No operation selected this field in the last 7 days, so removing it breaks nothing that is live.',
};

const fullName: SchemaChange = {
  coordinate: 'User.fullName',
  change: 'Field removed',
  usage: '9.7K requests',
  usageTone: 'danger',
  details: fullNameDetails,
};
const reviewsFirst: SchemaChange = {
  coordinate: 'User.reviews(first:)',
  change: 'Argument made required',
  usage: '44.8K requests',
  usageTone: 'danger',
  details: reviewsDetails,
};
const handle: SchemaChange = {
  coordinate: 'User.handle',
  change: 'Field removed',
  usage: 'no usage',
  details: handleDetails,
};

export type CheckChangeGroup = {
  label: string;
  count: number;
  /** Beside the count: the days the usage is from. */
  meta?: string;
  /** The block that needs action is the panel. */
  panel?: boolean;
  changes: readonly SchemaChange[];
  /** The coordinates of the rows that start open. */
  open?: readonly string[];
};

const safeChanges = (count: number, changes: [string, string][]): CheckChangeGroup => ({
  label: 'Safe changes',
  count,
  changes: changes.map(([coordinate, change]) => ({ coordinate, change })),
});

const policyWarnings: CheckChangeGroup = {
  label: 'Policy warnings',
  count: 1,
  changes: [
    {
      coordinate: 'User.nickname',
      change: 'Description is required',
      usage: 'require-description',
    },
  ],
};

const safe = { tone: 'success' as const, label: 'Safe' };
const breaking = { tone: 'danger' as const, label: 'Breaking' };
const noUsage = { tone: 'success' as const, label: 'No usage' };

const safeFileChanges: FileChange[] = [
  { coordinate: 'User.avatarUrl', status: safe },
  { coordinate: 'User.pronouns', status: safe },
  { coordinate: 'User.lastSeenAt', status: safe },
  { coordinate: 'User', status: safe },
  { coordinate: 'Invitation.invitedBy', status: safe },
];

/** What one graph of a check found: the target's own graph, or a contract's. */
export type CheckFindings = {
  stats?: StatGroupEntry[];
  groups: readonly CheckChangeGroup[];
  /** The Subgraph tab's list, in the order the changes come in the file. */
  fileChanges: readonly FileChange[];
};

export type CheckScene = CheckFindings & {
  id: string;
  head: { title: string; lede: string };
  outcome: 'failed' | 'passed' | 'approved';
  subgraph: string;
  /** The pull request or branch an approval carries over to. */
  context: string;
  /** A check that didn't compose has no schema to compare. */
  composed: boolean;
  /** Whether the subgraph's schema differs from the one in production. */
  changed: boolean;
  /** What Approve asks, on a check with unapproved breaking changes. */
  approve?: { title: string; description: string; done: string; approved: string };
  approval?: { comment?: string; by: string };
  graphs: { defaultGraph: CheckGraph; contracts: CheckGraph[] };
  /** In place of the change blocks, for a check that found nothing. */
  message?: string;
  errors?: readonly CompositionError[];
  facts: readonly FactEntry[];
  contracts?: readonly FactEntry[];
  /** The usage rule the check ran with. */
  rule?: string;
  policy: readonly { coordinate: string; text: string; rule: string }[];
  /** What a contract's graph found, by its name. The others found what the default graph did. */
  contractFindings?: Record<string, CheckFindings>;
};

const allPassed = [contract('public-api'), contract('partner'), contract('internal')];
const passedGraphs = (reason: string) =>
  ['public-api', 'partner', 'internal'].map(name => graph(name, reason, passed));

/** Every state Figma draws of a check's page, by the `state` control's values. */
export const checkScenes = {
  failed: {
    id: 'e7b40d2',
    head: {
      title: 'Failed. Two breaking changes would reach live clients.',
      lede: 'Nadia checked the users subgraph 4 min ago against version 8f3a2c1. Six other changes are safe.',
    },
    outcome: 'failed',
    subgraph: 'users',
    context: 'acme/api#412',
    composed: true,
    changed: true,
    approve: {
      title: 'Approve two breaking changes?',
      description:
        'This check will pass. Later checks on acme/api#412 will also pass with these two changes.',
      done: 'Check approved',
      approved: 'Approved. You accepted two breaking changes.',
    },
    graphs: {
      defaultGraph: graph('default', '2 unapproved breaking changes', failed),
      contracts: [
        graph('public-api', '1 unapproved breaking change', failed),
        graph('partner', '3 safe changes', passed),
        graph('internal', '5 safe changes', passed),
      ],
    },
    stats: [
      stat('Breaking changes', '3', '2 unapproved', '1 has no usage'),
      stat('Safe changes', '5', '2 kinds', 'additions, descriptions'),
      stat('Policy', '1', '1 warning', 'no errors'),
      stat('Contracts', '3', '1 failed', 'public-api'),
    ],
    groups: [
      {
        label: 'Breaking changes',
        count: 3,
        meta: usageMeta,
        panel: true,
        changes: [fullName, reviewsFirst, handle],
        open: ['User.fullName'],
      },
      safeChanges(5, [
        ['3', 'Fields added'],
        ['2', 'Descriptions changed'],
      ]),
      policyWarnings,
    ],
    facts: facts(
      result('Failed', 'danger'),
      'users',
      'Nadia',
      'acme/api#412',
      'e7b40d2',
      'Today 14:02',
    ),
    contracts: [
      contract('public-api', '1 breaking change', 'danger'),
      contract('partner'),
      contract('internal'),
    ],
    rule,
    fileChanges: [
      { coordinate: 'User.reviews(first:)', status: breaking, usage: '44.8K requests' },
      { coordinate: 'User.fullName', status: breaking, usage: '9.7K requests' },
      { coordinate: 'User.handle', status: noUsage },
      ...safeFileChanges,
    ],
    policy: [
      {
        coordinate: 'User.nickname',
        text: 'User.nickname needs a description',
        rule: 'require-description',
      },
    ],
    contractFindings: {
      'public-api': {
        stats: [
          stat('Breaking changes', '1', '1 unapproved', 'in public-api'),
          stat('Safe changes', '3', '2 kinds', 'additions, descriptions'),
        ],
        groups: [
          {
            label: 'Breaking changes',
            count: 1,
            meta: usageMeta,
            panel: true,
            changes: [fullName],
            open: ['User.fullName'],
          },
          safeChanges(3, [
            ['2', 'Fields added'],
            ['1', 'Description changed'],
          ]),
        ],
        fileChanges: [
          { coordinate: 'User.fullName', status: breaking, usage: '9.7K requests' },
          {
            coordinate: 'User.reviews(first:)',
            status: { tone: 'neutral', label: 'Not in contract' },
          },
          { coordinate: 'User.handle', status: noUsage },
          ...safeFileChanges,
        ],
      },
    },
  },
  passed: {
    id: '90fe12a',
    head: {
      title: 'Passed. All five changes are safe.',
      lede: 'Nadia checked the users subgraph 1 hr ago against version 8f3a2c1.',
    },
    outcome: 'passed',
    subgraph: 'users',
    context: 'acme/api#412',
    composed: true,
    changed: true,
    graphs: {
      defaultGraph: graph('default', '5 safe changes', passed),
      contracts: passedGraphs('Passed'),
    },
    stats: [
      stat('Breaking changes', '0', 'none'),
      stat('Safe changes', '5', '2 kinds', 'additions, descriptions'),
      stat('Policy', '0', 'no messages'),
      stat('Contracts', '3', 'all passed'),
    ],
    groups: [
      safeChanges(5, [
        ['3', 'Fields added'],
        ['2', 'Descriptions changed'],
      ]),
    ],
    facts: facts(
      result('Passed', 'success'),
      'users',
      'Nadia',
      'acme/api#412',
      '90fe12a',
      'Today 13:06',
    ),
    contracts: allPassed,
    rule,
    fileChanges: safeFileChanges,
    policy: [],
  },
  approved: {
    id: '4d0a91c',
    head: {
      title: 'Approved. Kim accepted one breaking change.',
      lede: 'Alex checked the reviews subgraph 42 min ago against version 8f3a2c1. Two other changes are safe.',
    },
    outcome: 'approved',
    subgraph: 'reviews',
    context: 'acme/api#408',
    composed: true,
    changed: true,
    approval: {
      comment: '“The mobile app stopped reading this last week. Safe to drop.”',
      by: 'Kim, for this check and later checks on acme/api#408',
    },
    graphs: {
      defaultGraph: graph('default', '1 approved breaking change', approved),
      contracts: passedGraphs('Passed'),
    },
    stats: [
      stat('Breaking changes', '1', '1 approved', 'by Kim'),
      stat('Safe changes', '2', '1 kind', 'additions'),
      stat('Policy', '0', 'no messages'),
      stat('Contracts', '3', 'all passed'),
    ],
    groups: [
      {
        label: 'Breaking changes',
        count: 1,
        meta: usageMeta,
        changes: [
          { coordinate: 'Review.legacyScore', change: 'Field removed', usage: 'approved by Kim' },
        ],
      },
      safeChanges(2, [['2', 'Fields added']]),
    ],
    facts: facts(
      result('Approved', 'info'),
      'reviews',
      'Alex',
      'acme/api#408',
      '4d0a91c',
      'Today 13:24',
    ),
    contracts: allPassed,
    rule,
    fileChanges: [
      { coordinate: 'Review.legacyScore', status: { tone: 'info', label: 'Approved' } },
      { coordinate: 'Review.helpfulCount', status: safe },
      { coordinate: 'Review.editedAt', status: safe },
    ],
    policy: [],
  },
  'composition failed': {
    id: 'b19c3fe',
    head: {
      title: 'Failed. The supergraph doesn’t compose.',
      lede: 'Alex checked the products subgraph 18 min ago. Changes and contracts can’t be compared until it composes.',
    },
    outcome: 'failed',
    subgraph: 'products',
    context: 'acme/api#409',
    composed: false,
    changed: true,
    graphs: { defaultGraph: graph('default', '3 composition errors', failed), contracts: [] },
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
    facts: facts(
      result('Failed', 'danger'),
      'products',
      'Alex',
      'acme/api#409',
      'b19c3fe',
      'Today 13:48',
    ),
    fileChanges: [],
    policy: [],
  },
  'no changes': {
    id: '77c0b3d',
    head: {
      title: 'Passed. Nothing changed.',
      lede: 'renovate checked the orders subgraph 1 hr ago against version 8f3a2c1.',
    },
    outcome: 'passed',
    subgraph: 'orders',
    context: 'acme/api#407',
    composed: true,
    changed: false,
    graphs: {
      defaultGraph: graph('default', 'No changes', passed),
      contracts: passedGraphs('No changes'),
    },
    groups: [],
    message: 'This schema matches the one in production.',
    facts: facts(
      result('Passed', 'success'),
      'orders',
      'renovate',
      'acme/api#407',
      '77c0b3d',
      'Today 13:02',
    ),
    contracts: allPassed,
    fileChanges: [],
    policy: [],
  },
} satisfies Record<string, CheckScene>;

export type CheckSceneName = keyof typeof checkScenes;

/** A Monolith has one schema: no subgraph, no contracts and no composition. */
export const checkMonolithScene: CheckScene = {
  ...checkScenes.failed,
  head: {
    title: checkScenes.failed.head.title,
    lede: 'Nadia checked the schema 4 min ago against version 8f3a2c1. Six other changes are safe.',
  },
  graphs: { defaultGraph: checkScenes.failed.graphs.defaultGraph, contracts: [] },
  stats: checkScenes.failed.stats.slice(0, 3),
  facts: checkScenes.failed.facts.filter(
    fact => fact.label !== 'Subgraph' && fact.label !== 'Composed on',
  ),
  contracts: undefined,
  contractFindings: undefined,
};

/** The scene a check's id opens. The rows Figma draws no page for open the one closest to them. */
export const checkSceneOf = (id: string): CheckSceneName => {
  const drawn = (Object.keys(checkScenes) as CheckSceneName[]).find(
    name => checkScenes[name].id === id,
  );
  if (drawn) {
    return drawn;
  }
  const found = [...checkRows, ...checkOlderRows].find(entry => entry.id === id);
  return found?.result === approved
    ? 'approved'
    : found?.result === failed
      ? String(found.found).startsWith('Composition')
        ? 'composition failed'
        : 'failed'
      : found?.changed === false
        ? 'no changes'
        : 'passed';
};

const usersSdl = (after: boolean, federation: boolean) => `${
  federation
    ? `extend schema
  @link(url: "https://specs.apollo.dev/federation/v2.3", import: ["@key", "@shareable"])

`
    : ''
}type Query {
  me: User
  user(id: ID!): User
  invitations(first: Int, after: ID): InvitationConnection!
}

scalar DateTime

"""${after ? 'A person who can sign in to one or more organizations.' : 'A person with access to one or more organizations.'}"""
type User${federation ? ' @key(fields: "id")' : ''} {
  id: ID!
  displayName: String!${
    after
      ? `
  avatarUrl: String
  pronouns: String`
      : ''
  }
  email: String!
  reviews(first: Int${after ? '!' : ''}, after: ID): ReviewConnection!${
    after
      ? ''
      : `
  fullName: String! @deprecated(reason: "Use displayName")
  handle: String @deprecated`
  }
  nickname: String @deprecated${
    after
      ? `
  lastSeenAt: DateTime`
      : ''
  }
}

type ReviewConnection {
  edges: [ReviewEdge!]!
  pageInfo: PageInfo!
  totalCount: Int!
}

type ReviewEdge {
  cursor: ID!
  node: Review!
}

type Review${federation ? ' @key(fields: "id")' : ''} {
  id: ID!
  rating: Int!
  body: String
}

type PageInfo${federation ? ' @shareable' : ''} {
  hasNextPage: Boolean!
  hasPreviousPage: Boolean!
  startCursor: ID
  endCursor: ID
}

type InvitationConnection {
  edges: [InvitationEdge!]!
  pageInfo: PageInfo!
}

type InvitationEdge {
  cursor: ID!
  node: Invitation!
}

type Invitation {
  id: ID!
  email: String!
  """${after ? 'The member who invited this user, if any.' : 'Who invited this user.'}"""
  invitedBy: User
  expiresAt: DateTime!
}`;

// Figma draws neither of these two: they are the subgraph's text with the supergraph's marks.
const supergraphSdl = (after: boolean) => `schema
  @link(url: "https://specs.apollo.dev/link/v1.0")
  @link(url: "https://specs.apollo.dev/join/v0.3", for: EXECUTION) {
  query: Query
}

enum join__Graph {
  REVIEWS @join__graph(name: "reviews", url: "https://reviews.example.com/graphql")
  USERS @join__graph(name: "users", url: "https://users.example.com/graphql")
}

${usersSdl(after, false)
  .replaceAll(/^type (\w+) \{$/gm, 'type $1 @join__type(graph: USERS) {')
  .replace('scalar DateTime', 'scalar DateTime @join__type(graph: USERS)')}`;

/** The SDL a check's schema tabs compare. Every check shows the same text. */
export const checkSdl = {
  subgraph: { before: usersSdl(false, true), after: usersSdl(true, true) },
  api: { before: usersSdl(false, false), after: usersSdl(true, false) },
  supergraph: { before: supergraphSdl(false), after: supergraphSdl(true) },
};

/** A scene's policy messages as rows under the lines of `sdl` that define them. */
export const checkPolicyMessages = (scene: CheckScene, sdl: string): SdlMessage[] => {
  const lines = sdl.split('\n');
  return scene.policy.flatMap(message => {
    const field = message.coordinate.split('.')[1] ?? message.coordinate;
    const line = lines.findIndex(text => text.trimStart().startsWith(`${field}:`)) + 1;
    return line > 0
      ? [{ line, tone: 'warning' as const, text: message.text, code: message.rule }]
      : [];
  });
};

export type CheckTab = 'changes' | 'subgraph' | 'api' | 'supergraph' | 'policy';

/** A contract has no Policy tab: policy is not per contract. A Monolith has one schema. */
export const checkTabs = (monolith: boolean, contractGraph: boolean) =>
  monolith
    ? [
        { value: 'changes', label: 'Changes' },
        { value: 'api', label: 'Schema' },
        { value: 'policy', label: 'Policy' },
      ]
    : [
        { value: 'changes', label: 'Changes' },
        { value: 'subgraph', label: 'Subgraph' },
        { value: 'api', label: 'API schema' },
        { value: 'supergraph', label: 'Supergraph' },
        ...(contractGraph ? [] : [{ value: 'policy', label: 'Policy' }]),
      ];

export const schemaChangesLabels: SchemaChangesLabels = {
  operations: 'Affected operations',
  clients: 'Affected clients',
  deployments: 'Affected app deployments',
  columns: { operation: 'Operation', seenIn: 'Seen in', requests: 'Reqs', share: 'Share' },
};

/** The wording of Figma's Check page. */
export const check = {
  back: 'All checks',
  overline: (id?: string) => (id ? `Check · ${id}` : 'Check'),
  approve: 'Approve',
  approveForm: {
    comment: 'Comment (optional)',
    placeholder: 'Why is this safe to ship?',
    cancel: 'Cancel',
    submit: 'Approve changes',
    // Figma draws no failed approval.
    error: 'The check couldn’t be approved. Try again.',
    by: (context: string) => `Sam Rivera, for this check and later checks on ${context}`,
    approvedBy: 'approved by Sam Rivera',
  },
  cantApprove: {
    title: 'You can’t approve this check',
    text: 'Approving needs the permission to approve checks. Authors can’t approve their own while self-approval is off.',
  },
  tabs: 'View',
  found: 'What it found',
  changes: 'Changes',
  errors: 'Composition errors',
  approval: 'Approval',
  about: 'About this check',
  contracts: 'Contracts',
  rule: { title: 'Rule this check used', link: 'Check rules' },
  links: { insights: 'See usage in Insights', schema: 'Open in Schema' },
  fileChanges: { title: 'Changes in this file' },
  fileChangesNote: 'Requests to production and staging, from 10 to 16 Nov.',
  messages: { title: 'Messages' },
  warning: 'Warning',
  diff: {
    labels: {
      view: 'View',
      diff: 'Diff',
      full: 'Full schema',
      tooLarge:
        'This diff is too large to show. Every change is listed in Changes, and you can download the schema.',
    },
    download: 'Download',
    summary: ({ added, removed }: { added: number; removed: number }) =>
      added + removed === 0 ? 'unchanged' : `${added} added, ${removed} removed`,
    policy: (warnings: number) =>
      warnings === 0 ? 'no messages' : `${warnings} warning${warnings === 1 ? '' : 's'}, no errors`,
  },
  // Figma draws no schema tabs for a check that didn't compose.
  notComposed: 'This check didn’t compose, so there is no schema to compare.',
  // Figma draws no failed load.
  failed: 'This check couldn’t be loaded. Nothing was changed.',
  retry: 'Retry',
  notFound: {
    title: 'This check can’t be found.',
    lede: 'The link may be for another target, or the check may be older than your plan keeps.',
  },
};

/** The words every list of schema changes shares. */
export const changeWords = {
  levels: { BREAKING: 'Breaking', DANGEROUS: 'Dangerous', SAFE: 'Safe' },
  someone: 'Someone',
  schema: 'schema',
};

const breakingWords = (count: number) =>
  `${numberWord(count)} breaking ${count === 1 ? 'change' : 'changes'}`;

/** The sentences of a check nectar answers, made from its names and counts. */
export const checkWords = {
  results: { failed: 'Failed', approved: 'Approved', passed: 'Passed' },
  breakingWords,
  usage: {
    approvedBy: (name: string) => `approved by ${name}`,
    none: 'no usage',
    requests: (compact: string) => `${compact} requests`,
    unused: (days: number) =>
      `No operation used this in the last ${days} days, so the change breaks nothing that is live.`,
    used: (operations: number, clients: number, days: number) =>
      `${capital(numberWord(operations))} ${
        operations === 1 ? 'operation' : 'operations'
      } from ${plural(clients, 'client')} used this in the last ${days} days. ${
        operations === 1 ? 'It' : 'They'
      } will fail once the change is live.`,
    deployment: (name: string, version: string) => `${name} ${version}`,
    operations: (count: number) => plural(count, 'operation'),
    window: (days: number) => `usage from the last ${days} days`,
  },
  reasons: {
    errors: (count: number) => plural(count, 'composition error'),
    unapproved: (count: number) => plural(count, 'unapproved breaking change'),
    approved: (count: number) => plural(count, 'approved breaking change'),
    none: 'No changes',
    safe: (count: number) => plural(count, 'safe change'),
  },
  line: (line: number) => `line ${line}`,
  titles: {
    didnt: (monolith: boolean) =>
      `Failed. The ${monolith ? 'schema' : 'supergraph'} doesn’t compose.`,
    breaking: (unapproved: number) =>
      `Failed. ${capital(breakingWords(unapproved))} would reach live clients.`,
    policy: (errors: number) => `Failed. ${capital(plural(errors, 'policy error'))} to fix.`,
    approved: (approver: string | undefined, accepted: number) =>
      `Approved. ${approver} accepted ${breakingWords(accepted)}.`,
    passed: (total: number) =>
      total === 0
        ? 'Passed. Nothing changed.'
        : total === 1
          ? 'Passed. The one change is safe.'
          : `Passed. ${total === 2 ? 'Both' : `All ${numberWord(total)}`} changes are safe.`,
  },
  ledes: {
    checked: (
      author: string,
      monolith: boolean,
      subgraph: string,
      ago: string,
      compared?: string,
    ) =>
      `${author} checked the ${monolith ? 'schema' : `${subgraph} subgraph`} ${ago}${
        compared ? ` against version ${compared}` : ''
      }.`,
    cantCompare: 'Changes can’t be compared until it composes.',
    others: (count: number) =>
      `${capital(numberWord(count))} other ${count === 1 ? 'change is' : 'changes are'} safe.`,
  },
  stats: {
    breaking: 'Breaking changes',
    safe: 'Safe changes',
    policy: 'Policy',
    contracts: 'Contracts',
    none: 'none',
    approved: (count: number) => `${count} approved`,
    unapproved: (count: number) => `${count} unapproved`,
    by: (approver: string) => `by ${approver}`,
    unused: (count: number) => `${count} ${count === 1 ? 'has' : 'have'} no usage`,
    kinds: (count: number) => plural(count, 'kind'),
    noMessages: 'no messages',
    warnings: (count: number) => plural(count, 'warning'),
    errors: (count: number) => plural(count, 'error'),
    noErrors: 'no errors',
    allPassed: 'all passed',
    failed: (count: number) => `${count} failed`,
  },
  groups: {
    policy: (errors: boolean) => (errors ? 'Policy errors and warnings' : 'Policy warnings'),
  },
  fileStatuses: { approved: 'Approved', unused: 'No usage', breaking: 'Breaking' },
  defaultGraph: 'Default graph',
  facts: {
    result: 'Result',
    subgraph: 'Subgraph',
    author: 'Author',
    context: 'PR or branch',
    commit: 'Commit',
    compared: 'Compared with',
    checked: 'Checked',
  },
  approve: {
    title: (unapproved: number) => `Approve ${breakingWords(unapproved)}?`,
    description: (unapproved: number, context?: string | null) =>
      `This check will pass.${
        context
          ? ` Later checks on ${context} will also pass with ${
              unapproved === 1 ? 'this change' : 'these changes'
            }.`
          : ''
      }`,
    done: 'Check approved',
    approved: (unapproved: number) => `Approved. You accepted ${breakingWords(unapproved)}.`,
  },
  approval: {
    comment: (comment: string) => `“${comment}”`,
    by: (approver: string, context?: string | null) =>
      context ? `${approver}, for this check and later checks on ${context}` : approver,
  },
  matches: (target: string) => `This schema matches the one in ${target}.`,
  contractBreaking: (count: number) => plural(count, 'breaking change'),
  rules: {
    usage: (seenIn: string, days: number) =>
      `Requests to ${seenIn} in the ${days} days before the check. A breaking change is safe when nothing used what it changes.`,
    off: 'The usage rule is off, so every breaking change fails the check.',
  },
};

/** The words of the checks nectar lists and of the rules they are judged by. */
export const checksWords = {
  results: checkWords.results,
  found: {
    didnt: (errors: number) => `Composition failed, ${plural(errors, 'error')}`,
    approved: (breaking: number, approver?: string) =>
      `${plural(breaking, 'breaking change')}, approved${approver ? ` by ${approver}` : ''}`,
    policy: (count: number) => plural(count, 'policy error'),
    unapproved: (count: number) => plural(count, 'unapproved breaking change'),
    none: 'No changes',
  },
  head: (checks: number, failed: number, awaiting: number) => {
    const said =
      failed === 0
        ? `The last ${plural(checks, 'check')} passed.`
        : `${failed} of the last ${plural(checks, 'check')} failed.`;
    return awaiting === 0
      ? said
      : `${said} ${capital(numberWord(awaiting))} ${awaiting === 1 ? 'awaits' : 'await'} approval.`;
  },
  rules: {
    breaking: {
      label: 'Breaking changes',
      unused: 'Safe when unused',
      window: (days: number) => `no requests in ${plural(days, 'day')}`,
      always: 'Always fail',
      off: 'the usage rule is off',
    },
    dangerous: {
      label: 'Dangerous changes',
      fail: 'Fail',
      treated: 'treated as breaking',
      pass: 'Pass',
      notTreated: 'not treated as breaking',
    },
    selfApproval: {
      label: 'Self-approval',
      on: 'On',
      authors: 'authors can approve',
      off: 'Off',
      others: 'someone else approves',
    },
    policy: {
      label: 'Schema policy',
      rules: (count: number) => plural(count, 'rule'),
      failing: (count: number) => `${count} fail the check`,
      none: 'No rules',
      notLinted: 'nothing is linted',
    },
    contracts: {
      label: 'Contracts',
      always: 'checked every time',
      none: 'None',
      defaultOnly: 'default graph only',
    },
  },
};
