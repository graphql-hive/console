/** Example content for the Proposals screens. Not shipped. */
import type { FactEntry } from '@graphql-hive/honeycomb-primitives';
import type { FileChange } from '../components/blocks/history/file-changes';
import type { VersionSubgraphRow } from '../components/blocks/history/version-subgraphs';
import type { ProposalCheckRow } from '../components/blocks/proposals/proposal-checks';
import type { ProposalRow } from '../components/blocks/proposals/proposals-block';
import type { StatGroupEntry } from '../components/blocks/stat-group/stat-group';
import type { CompositionError } from '../components/data/composition-errors/composition-errors';
import type { SchemaChange } from '../components/data/schema-changes/schema-changes';
import type { TableStatus } from '../components/data/table/table';
import type { FilterOption } from '../components/filters/filter-panel/filter-panel';
import type { ReviewThreadComment } from '../components/patterns/review-comment/review-thread';
import { capital, numberWord, plural } from './labels';
import type { SchemaProject } from './schema';

export const proposalStages = ['draft', 'review', 'awaiting', 'implemented', 'canceled'] as const;
export type ProposalStage = (typeof proposalStages)[number];

export const stageStatus: Record<ProposalStage, TableStatus & { label: string }> = {
  draft: { tone: 'neutral', label: 'Draft' },
  review: { tone: 'info', label: 'Ready for review' },
  awaiting: { tone: 'warning', label: 'Awaiting implementation' },
  implemented: { tone: 'success', label: 'Implemented' },
  canceled: { tone: 'neutral', label: 'Canceled' },
};

/** The stages the list shows until the Stage filter says otherwise. */
export const activeStages: readonly ProposalStage[] = ['draft', 'review', 'awaiting'];

type Row = Omit<ProposalRow, 'stage' | 'href' | 'render'> & { stage: ProposalStage };

const row = (
  id: string,
  title: string,
  stage: ProposalStage,
  subgraphs: string[],
  author: string,
  composes: boolean,
  updated: string,
): Row => ({
  id,
  title,
  stage,
  subgraphs,
  author,
  composition: { label: composes ? 'Composes' : 'Doesn’t compose' },
  updated,
});

/** The proposals on `storefront-api / production`, most recently updated first. */
export const proposalRows: Row[] = [
  row('1048', 'Add pronouns and avatar to User', 'review', ['users'], 'Nadia', true, '2 hr ago'),
  row(
    '1047',
    'Split Order.total into net and tax',
    'review',
    ['orders', 'payments'],
    'Tomas',
    false,
    '5 hr ago',
  ),
  row('1045', 'Deprecate User.fullName', 'review', ['users'], 'Mira', true, 'Yesterday'),
  row(
    '1044',
    'Loyalty points on Product',
    'awaiting',
    ['products', 'loyalty'],
    'Kim',
    true,
    '2 days ago',
  ),
  row('1046', 'Cursor pagination for reviews', 'draft', ['reviews'], 'Nadia', true, '3 days ago'),
  row('1043', 'Inventory reservations', 'draft', ['inventory'], 'Alex', true, '19 Nov'),
  row(
    '1041',
    'Product.rating as a Float',
    'implemented',
    ['products', 'reviews'],
    'Kim',
    true,
    '18 Nov',
  ),
  row('1040', 'Remove legacy coupon fields', 'canceled', ['orders'], 'Mira', false, '17 Nov'),
  row('1038', 'Payment method on Order', 'implemented', ['payments'], 'Tomas', true, '14 Nov'),
  row('1036', 'Invitation expiry', 'implemented', ['users'], 'Nadia', true, '12 Nov'),
];

/** Older proposals, for Load more. */
export const proposalOlderRows: Row[] = [
  row('1033', 'Order.estimatedDelivery', 'implemented', ['orders'], 'Alex', true, '9 Nov'),
  row('1031', 'Wishlist sharing', 'canceled', ['wishlist'], 'Kim', true, '7 Nov'),
  row('1029', 'Search suggestions', 'implemented', ['search'], 'Mira', true, '4 Nov'),
];

export const proposalStageStats: StatGroupEntry[] = [
  { label: 'Draft', value: '2', caption: 'not shared yet' },
  { label: 'Ready for review', value: '3', caption: 'oldest opened 4 days ago' },
  { label: 'Awaiting implementation', value: '1', caption: 'approved 2 days ago' },
  { label: 'Implemented', value: '14', caption: 'latest yesterday' },
  { label: 'Canceled', value: '3' },
];

export const proposalStageOptions: FilterOption[] = proposalStages.map(stage => ({
  value: stage,
  label: stageStatus[stage].label,
}));

export const proposalAuthorOptions: FilterOption[] = ['Alex', 'Kim', 'Mira', 'Nadia', 'Tomas'].map(
  name => ({ value: name, label: name }),
);

const unit = (project: SchemaProject) => (project === 'stitching' ? 'service' : 'subgraph');

export const proposalsBlockLabels = (project: SchemaProject) => ({
  title: 'Proposals',
  columns: {
    proposal: 'Proposal',
    stage: 'Stage',
    subgraphs: project === 'monolith' ? undefined : `${capital(unit(project))}s`,
    author: 'Author',
    composition: 'Composition',
    updated: 'Updated',
  },
  loadMore: 'Load more',
});

/** The wording of Figma's Proposals page. */
export const proposals = {
  docs: { children: 'How proposals work', href: 'https://example.com/docs/schema-proposals' },
  propose: 'Propose a change',
  noPermission: 'Proposing a change needs the Modify schema proposals permission.',
  head: {
    title: 'Three proposals are ready for review.',
    lede: 'A proposal is a schema change people agree on before anyone builds it. Hive checks it against this target each time it is edited.',
  },
  loadingTitle: 'Loading proposals…',
  viewOnly:
    'You can read proposals but not create or change them. Ask an admin for the Modify schema proposals permission.',
  byStage: 'By stage',
  filters: {
    stage: 'Stage',
    author: 'Author',
    allStages: 'All stages',
    stages: (count: number) => `${count} stages`,
    authors: (count: number) => `${count} authors`,
    empty: 'Nothing matches.',
  },
  showing: {
    active: (count: number) => `${count} active ${count === 1 ? 'proposal' : 'proposals'}`,
    activeOf: (count: number, total: number) => `${count} of ${total} active proposals`,
    latest: (count: number) => `Showing the latest ${count}`,
    all: (count: number) => `Showing all ${count}`,
  },
  nothingMatches: { message: 'No proposals match these filters.', action: 'Clear filters' },
  empty: {
    title: 'No proposals yet',
    body: 'Propose a change to agree on a schema before anyone builds it. Hive checks it against this target and keeps the discussion next to the diff.',
  },
  failed: {
    title: 'Proposals couldn’t load.',
    lede: 'Something went wrong on our side and we’ve been told. Nothing was changed. Try again in a moment.',
    retry: 'Try again',
  },
};

const none: [string, string] = ['0', 'none'];
const counts = (
  breaking: [string, string],
  safe: [string, string],
  subgraphs: string,
  project: SchemaProject,
): StatGroupEntry[] => [
  { label: 'Breaking changes', value: breaking[0], caption: breaking[1] },
  { label: 'Dangerous changes', value: '0', caption: 'none' },
  { label: 'Safe changes', value: safe[0], caption: safe[1] },
  ...(project === 'monolith'
    ? []
    : [{ label: `${capital(unit(project))}s`, value: subgraphs, caption: 'of 14' }]),
];

const updated: TableStatus = { tone: 'info', label: 'Updated' };
const changedRow = (name: string, changes = '4 changes'): VersionSubgraphRow => ({
  name,
  change: updated,
  version: 'c19e44d → proposed',
  changes,
});

const safeGroup = {
  label: 'Safe changes',
  count: 4,
  changes: [
    { coordinate: '3', change: 'Fields added' },
    { coordinate: '1', change: 'Description changed' },
  ] as SchemaChange[],
};

export type ProposalScene = {
  id: string;
  title: string;
  stage: ProposalStage;
  lede: string;
  description: string;
  composes: boolean;
  errors?: readonly CompositionError[];
  breaking?: [string, string];
  safe: [string, string];
  groups: readonly { label: string; count: number; changes: readonly SchemaChange[] }[];
  subgraphs: readonly VersionSubgraphRow[];
  subgraphsNote: string;
  author: string;
  proposed: string;
  edited: string;
  compared: string;
  /** What the aside's Checks block says. */
  checks: string;
  /** The thread the Schema tab opens with. */
  thread: 'pronouns' | 'fullName';
  diffSummary?: string;
};

/** Every proposal Figma draws a page for, by the `state` control's values. */
export const proposalScenes = {
  'ready for review': {
    id: '1048',
    title: 'Add pronouns and avatar to User',
    stage: 'review',
    lede: 'Nadia proposed this on 24 Nov and edited it today at 14:02. It composes, and all four changes are safe.',
    description:
      'Clients want to show how a person likes to be addressed, and the web app needs an avatar next to every name. This adds three optional fields to User and rewrites its description. Nothing is removed.',
    composes: true,
    safe: ['4', '2 kinds'],
    groups: [safeGroup],
    subgraphs: [changedRow('users')],
    subgraphsNote: '13 subgraphs didn’t change.',
    author: 'Nadia',
    proposed: '24 Nov',
    edited: 'Today 14:02',
    compared: '8f3a2c1',
    checks: 'Two checks ran on the latest edit, one for each changed subgraph. Both passed.',
    thread: 'pronouns',
  },
  'doesn’t compose': {
    id: '1047',
    title: 'Split Order.total into net and tax',
    stage: 'review',
    lede: 'Tomas proposed this on 25 Nov. The orders and payments subgraphs no longer compose with the rest.',
    description:
      'Finance needs net and tax as separate amounts. Order.total stays for now and is deprecated, and payments reads the two new fields.',
    composes: false,
    errors: [
      {
        code: 'INVALID_FIELD_SHARING',
        message: 'Order.net is defined in orders and payments with different types: Money and Int.',
      },
      {
        code: 'INVALID_FIELD_SHARING',
        message: 'Order.tax can’t be resolved from payments. It has no @key that reaches Order.',
      },
    ],
    safe: ['5', '3 kinds'],
    groups: [],
    subgraphs: [changedRow('orders'), changedRow('payments', '1 change')],
    subgraphsNote: '12 subgraphs didn’t change.',
    author: 'Tomas',
    proposed: '25 Nov',
    edited: 'Today 11:20',
    compared: '8f3a2c1',
    checks: 'Two checks ran on the latest edit. Both failed on composition.',
    thread: 'pronouns',
  },
  'line changed': {
    id: '1045',
    title: 'Deprecate User.fullName',
    stage: 'review',
    lede: 'Mira proposed this on 21 Nov and edited it yesterday. It composes, with one breaking change.',
    description:
      'displayName replaced fullName a year ago. This deprecates fullName so clients move over before it is removed.',
    composes: true,
    breaking: ['1', 'no usage'],
    safe: ['1', '1 kind'],
    groups: [
      {
        label: 'Breaking changes',
        count: 1,
        changes: [{ coordinate: 'User.legacyName', change: 'Field removed' }],
      },
      {
        label: 'Safe changes',
        count: 1,
        changes: [{ coordinate: 'User.fullName', change: 'Field deprecated' }],
      },
    ],
    subgraphs: [changedRow('users', '2 changes')],
    subgraphsNote: '13 subgraphs didn’t change.',
    author: 'Mira',
    proposed: '21 Nov',
    edited: 'Yesterday',
    compared: '8f3a2c1',
    checks: 'One check ran on the latest edit. It passed.',
    thread: 'fullName',
  },
  draft: {
    id: '1046',
    title: 'Cursor pagination for reviews',
    stage: 'draft',
    lede: 'Nadia started this draft on 23 Nov. Mark it ready for review when you want other people to look.',
    description:
      'Offset pagination times out on products with many reviews. This moves Product.reviews to a cursor connection.',
    composes: true,
    safe: ['4', '2 kinds'],
    groups: [safeGroup],
    subgraphs: [changedRow('reviews')],
    subgraphsNote: '13 subgraphs didn’t change.',
    author: 'Nadia',
    proposed: '23 Nov',
    edited: '23 Nov',
    compared: '8f3a2c1',
    checks: 'Two checks ran on the latest edit, one for each changed subgraph. Both passed.',
    thread: 'pronouns',
  },
  'awaiting implementation': {
    id: '1044',
    title: 'Loyalty points on Product',
    stage: 'awaiting',
    lede: 'Alex approved this on 24 Nov. Hive marks it implemented when this target’s schema contains every change.',
    description: 'Adds loyalty points to Product so the storefront can show what an order earns.',
    composes: true,
    safe: ['4', '2 kinds'],
    groups: [safeGroup],
    subgraphs: [changedRow('products')],
    subgraphsNote: '13 subgraphs didn’t change.',
    author: 'Kim',
    proposed: '20 Nov',
    edited: '22 Nov',
    compared: '8f3a2c1',
    checks: 'Two checks ran on the latest edit, one for each changed subgraph. Both passed.',
    thread: 'pronouns',
  },
  implemented: {
    id: '1041',
    title: 'Product.rating as a Float',
    stage: 'implemented',
    lede: 'Hive found every change in version c40de71 on 18 Nov. The proposal is closed and can’t be edited.',
    description:
      'Ratings were rounded to whole stars. This changes Product.rating from Int to Float.',
    composes: true,
    safe: ['4', '2 kinds'],
    groups: [safeGroup],
    subgraphs: [changedRow('products')],
    subgraphsNote: '13 subgraphs didn’t change.',
    author: 'Kim',
    proposed: '11 Nov',
    edited: '14 Nov',
    compared: 'c40de71',
    checks: 'Three checks ran on the last edit. All passed.',
    thread: 'pronouns',
  },
  canceled: {
    id: '1040',
    title: 'Remove legacy coupon fields',
    stage: 'canceled',
    lede: 'Mira canceled this on 17 Nov. Reopen it to pick the work up again.',
    description:
      'The coupon fields on Order have had no requests for 90 days, so this removes them.',
    composes: false,
    safe: ['4', '2 kinds'],
    groups: [safeGroup],
    subgraphs: [changedRow('orders')],
    subgraphsNote: '13 subgraphs didn’t change.',
    author: 'Mira',
    proposed: '10 Nov',
    edited: '12 Nov',
    compared: '8f3a2c1',
    checks: 'One check ran on the last edit. It failed on composition.',
    thread: 'pronouns',
  },
} satisfies Record<string, ProposalScene>;

export type ProposalSceneName = keyof typeof proposalScenes;

/** The page each proposal in the list opens. One Figma doesn't draw opens the nearest stage's page. */
export const proposalSceneOf = (id: string): ProposalSceneName | undefined => {
  const names = Object.keys(proposalScenes) as ProposalSceneName[];
  const drawn = names.find(name => proposalScenes[name].id === id);
  if (drawn) {
    return drawn;
  }
  const listed = [...proposalRows, ...proposalOlderRows].find(entry => entry.id === id);
  return listed
    ? (names.find(name => proposalScenes[name].stage === listed.stage) ?? 'ready for review')
    : undefined;
};

export const proposalStats = (scene: ProposalScene, project: SchemaProject) =>
  counts(scene.breaking ?? none, scene.safe, String(scene.subgraphs.length), project);

export function proposalFacts(scene: ProposalScene, stage: ProposalStage): FactEntry[] {
  return [
    {
      label: 'Stage',
      value: stageStatus[stage].label,
      kind: 'status',
      tone: stageStatus[stage].tone,
    },
    {
      label: 'Composition',
      value: scene.composes ? 'Composes' : 'Doesn’t compose',
      kind: 'status',
      tone: scene.composes ? 'success' : 'danger',
    },
    { label: 'Author', value: scene.author },
    { label: 'Proposed', value: scene.proposed },
    { label: 'Last edited', value: scene.edited },
    { label: 'Compared with', value: scene.compared, kind: 'code' },
    { label: 'Composed with', value: 'Composition 1 · 0.27.1' },
  ];
}

export const proposalContracts = (scene: ProposalScene): FactEntry[] =>
  scene.composes
    ? [
        { label: 'public-api', value: 'Composes', kind: 'status', tone: 'success' },
        { label: 'partner', value: 'No changes', kind: 'status', tone: 'neutral' },
        { label: 'internal', value: 'Composes', kind: 'status', tone: 'success' },
      ]
    : ['public-api', 'partner', 'internal'].map(name => ({
        label: name,
        value: 'Not composed',
        kind: 'status' as const,
        tone: 'neutral' as const,
      }));

const passed: TableStatus = { tone: 'success', label: 'Passed' };
const failed: TableStatus = { tone: 'danger', label: 'Failed' };

export const proposalChecks = (scene: ProposalScene): ProposalCheckRow[] => {
  const name = scene.subgraphs[0]?.name ?? 'users';
  return [
    {
      id: 'e7b40d2',
      subgraph: name,
      result: scene.composes ? passed : failed,
      check: 'e7b40d2 · Today 14:02',
      found: scene.composes ? '4 safe changes' : 'Composition failed, 2 errors',
    },
    {
      id: 'b19c3fe',
      subgraph: name,
      result: passed,
      check: 'b19c3fe · Today 11:40',
      found: '3 safe changes',
    },
    {
      id: '4d0a91c',
      subgraph: name,
      result: failed,
      check: '4d0a91c · 25 Nov',
      found: 'Composition failed, 1 error',
    },
    {
      id: '98fe12e',
      subgraph: name,
      result: passed,
      check: '98fe12e · 24 Nov',
      found: '2 safe changes',
    },
  ];
};

const safe = { tone: 'success' as const, label: 'Safe' };

export const proposalFileChanges: FileChange[] = [
  { coordinate: 'User', status: safe },
  { coordinate: 'User.avatarUrl', status: safe },
  { coordinate: 'User.pronouns', status: safe },
  { coordinate: 'User.lastSeenAt', status: safe },
];

type Thread = {
  id: string;
  coordinate: string;
  comments: ReviewThreadComment[];
  resolved?: boolean;
  outdated?: { tag: string; line: string };
};

/** The threads a proposal's Schema tab opens with. */
export const proposalThreads: Record<ProposalScene['thread'], Thread[]> = {
  pronouns: [
    {
      id: 'open',
      coordinate: 'User.pronouns',
      comments: [
        {
          id: 'c1',
          author: 'Nadia',
          time: '2 hr ago',
          body: 'Should this be nullable? Older clients send no pronouns and we would rather return null than an empty string.',
        },
        {
          id: 'c2',
          author: 'Alex',
          time: '1 hr ago',
          body: 'Agreed, nullable. I will update the proposal.',
        },
      ],
    },
    {
      id: 'resolved',
      coordinate: 'User.pronouns',
      resolved: true,
      comments: [
        {
          id: 'c3',
          author: 'Tomas',
          time: 'Yesterday',
          body: 'Is this a free-text field or an enum?',
        },
        {
          id: 'c4',
          author: 'Nadia',
          time: 'Yesterday',
          body: 'Free text. People write their own.',
        },
      ],
    },
  ],
  fullName: [
    {
      id: 'outdated',
      coordinate: 'User.fullName',
      outdated: {
        tag: 'Line changed since',
        line: 'fullName: String! @deprecated(reason: "Use displayName")',
      },
      comments: [
        {
          id: 'c5',
          author: 'Mira',
          time: 'Yesterday',
          body: 'Two clients still select this. Can we keep it deprecated for one more release before removing it?',
        },
      ],
    },
  ],
};

export type ProposalThreadData = Thread;

export type StageStep = {
  id: string;
  to: ProposalStage;
  /** The step, on the toolbar and on the form's button. */
  label: string;
  /** Under the step in a menu. */
  hint: string;
  title: string;
  description: string;
  danger?: boolean;
  cancel?: string;
};

const step = (
  id: string,
  to: ProposalStage,
  label: string,
  hint: string,
  title: string,
  extra: Partial<StageStep> = {},
): StageStep => ({
  id,
  to,
  label,
  hint,
  title,
  description: `It moves to ${stageStatus[to].label}.`,
  ...extra,
});

// Figma draws Approve and Cancel proposal. The other steps' titles and hints follow their wording.
const ready = step(
  'ready',
  'review',
  'Ready for review',
  'Asks other people to look.',
  'Mark this ready for review?',
);
const approve = step(
  'approve',
  'awaiting',
  'Approve',
  'Agrees it can be built.',
  'Approve this proposal?',
);
const revert = step(
  'revert',
  'draft',
  'Revert to draft',
  'Takes it out of review.',
  'Revert this to a draft?',
);
const reopen = step(
  'reopen',
  'review',
  'Reopen',
  'Sends it back to review.',
  'Reopen this proposal?',
);
const reopenDraft = step(
  'reopen-draft',
  'draft',
  'Reopen as draft',
  'Opens it again, not shared yet.',
  'Reopen this as a draft?',
);
const cancel = step(
  'cancel',
  'canceled',
  'Cancel proposal',
  'Closes it. It can be reopened.',
  'Cancel this proposal?',
  {
    description: 'It moves to Canceled. It can be reopened later.',
    danger: true,
    cancel: 'Keep it',
  },
);

/**
 * The steps people can take from each stage: the one on the toolbar's button, then the rest behind
 * its caret. Awaiting implementation has no step forward, and only Hive sets Implemented.
 */
export const stageSteps: Record<ProposalStage, { forward?: StageStep; others: StageStep[] }> = {
  draft: { forward: ready, others: [cancel] },
  review: { forward: approve, others: [revert, cancel] },
  awaiting: { others: [revert, reopen, cancel] },
  implemented: { others: [] },
  canceled: { forward: reopen, others: [reopenDraft] },
};

const before = (federation: boolean) => `type Query {
  me: User
  user(id: ID!): User
}

"""
A person with access to one or more organizations.
"""
type User${federation ? ' @key(fields: "id")' : ''} {
  id: ID!
  displayName: String!
  email: String!
  nickname: String @deprecated
}

scalar DateTime`;

const after = (federation: boolean) => `type Query {
  me: User
  user(id: ID!): User
}

"""
A person who can sign in to one or more organizations.
"""
type User${federation ? ' @key(fields: "id")' : ''} {
  id: ID!
  displayName: String!
  avatarUrl: String
  pronouns: String
  email: String!
  nickname: String @deprecated
  lastSeenAt: DateTime
}

scalar DateTime`;

/** The SDL a proposal's schema tabs compare. Every proposal shows the same text. */
export const proposalSdl = {
  subgraph: { before: before(true), after: after(true) },
  schema: { before: before(false), after: after(false) },
};

export type ProposalTab = 'changes' | 'schema' | 'supergraph' | 'checks';

export const proposalTabs = (project: SchemaProject) => [
  { value: 'changes', label: 'Changes' },
  { value: 'schema', label: 'Schema' },
  ...(project === 'monolith' ? [] : [{ value: 'supergraph', label: 'Supergraph' }]),
  { value: 'checks', label: 'Checks' },
];

/** The wording of Figma's Proposal page. */
export const proposal = {
  back: 'All proposals',
  overline: (stage?: ProposalStage) =>
    stage ? `Proposal · ${stageStatus[stage].label}` : 'Proposal',
  edit: 'Edit',
  changeStage: 'Change stage',
  otherSteps: 'Other steps',
  comment: 'Comment (optional)',
  cancel: 'Cancel',
  moved: (stage: ProposalStage) => `Moved to ${stageStatus[stage].label}`,
  viewOnly:
    'You can read this proposal but not change it. Editing, commenting and stage changes need the Modify schema proposals permission.',
  tabs: 'View',
  description: 'Description',
  whatItChanges: 'What it changes',
  changesLoading: 'Changes',
  errors: 'Composition errors',
  about: 'About this proposal',
  contracts: 'Contracts',
  checks: { title: 'Checks', link: 'Open checks' },
  subgraphs: (project: SchemaProject) => ({
    title: `${capital(unit(project))}s`,
    columns: {
      subgraph: capital(unit(project)),
      change: 'Change',
      version: 'Version',
      changes: 'Changes',
    },
  }),
  picker: (project: SchemaProject) => ({
    title: `${capital(unit(project))}s`,
    search: `Find a ${unit(project)}`,
    clear: 'Clear',
    empty: `No ${unit(project)} matches.`,
  }),
  unchanged: (count: number) => `${count} unchanged`,
  diffTitle: {
    subgraph: (name: string, changed: boolean) =>
      changed ? `${name}@c19e44d → proposed` : `${name}@c19e44d`,
    schema: (compared: string) => `schema@${compared} → proposed`,
    supergraph: (compared: string) => `supergraph@${compared} → with this proposal`,
  },
  fileChanges: { title: 'Changes in this file' },
  checksTab: (project: SchemaProject) => ({
    title: 'Checks on this proposal',
    columns: {
      subgraph: project === 'monolith' ? undefined : capital(unit(project)),
      result: 'Result',
      check: 'Check',
      found: 'What it found',
    },
  }),
  checksNote: (project: SchemaProject) =>
    project === 'monolith'
      ? 'One check runs every time the proposal is edited. CI can attach its own with hive schema:check --schemaProposalId.'
      : `One check runs for each changed ${unit(project)} every time the proposal is edited. CI can attach its own with hive schema:check --schemaProposalId.`,
  comments: {
    title: 'Comments',
    none: 'No comments yet. Select a line in the diff to comment on that field or type.',
    outdated:
      'The line this comment was on has changed. The thread stays here until someone resolves it.',
    viewOnly: 'Replying and resolving need the Modify schema proposals permission.',
    place: (name: string) => `in ${name}`,
    reply: 'Reply',
    resolve: 'Resolve thread',
    show: 'Show',
    resolved: (count: number) => `Resolved · ${count} ${count === 1 ? 'comment' : 'comments'}`,
    start: 'Comment on this line',
    submit: 'Comment',
    cancel: 'Cancel',
    you: 'Sam Rivera',
    now: 'Just now',
  },
  // Figma draws no Supergraph tab for a proposal that doesn't compose.
  notComposed: 'This proposal doesn’t compose, so there is no supergraph to show.',
  // Figma draws no failed load.
  failed: 'This proposal couldn’t be loaded. Nothing was changed.',
  retry: 'Retry',
  notFound: {
    title: 'This proposal can’t be found.',
    lede: 'The link may be for another target, or the proposal may have been removed.',
  },
};

/** The schema of the subgraph Figma's New subgraph frame adds: nine lines, all additions. */
export const newSubgraphDraft = {
  name: 'notifications',
  url: 'https://notifications.acme.dev/graphql',
  title: 'Notification preferences',
  description: 'Lets people choose which emails they get. Adds a notifications subgraph.',
  sdl: `type Query {
  notificationPreferences: NotificationPreferences
}

type NotificationPreferences {
  productNews: Boolean!
  securityAlerts: Boolean!
  weeklyDigest: Boolean!
}`,
};

const editedVersion = (name: string) =>
  ({ users: '8b0f2a7', reviews: '5b1f8aa' })[name] ??
  `${(name.length * 7919).toString(16).padStart(4, '0')}b2d`.slice(0, 7);

/** The New proposal and Edit proposal pages share one editor; only these words differ. */
export const proposalEditor = {
  back: { new: 'All proposals', edit: 'Back to proposal' },
  overline: {
    new: 'New proposal',
    edit: (stage: ProposalStage) => `Proposal · ${stageStatus[stage].label}`,
  },
  title: { new: 'Propose a change', edit: (title: string) => `Edit ${title}` },
  lede: {
    new: (project: SchemaProject) =>
      project === 'monolith'
        ? 'Edit the schema. Hive checks it against this target when you save.'
        : `Edit the schema of each ${unit(project)} you want to change. Hive checks every changed ${unit(project)} against this target when you save.`,
    edit: (project: SchemaProject) =>
      project === 'monolith'
        ? 'Saving runs a new check. Comments stay on their coordinates.'
        : `Saving runs a new check for each ${unit(project)} you changed. Comments stay on their coordinates.`,
  },
  discard: 'Discard',
  submit: { new: 'Create draft', edit: 'Save and check' },
  views: { label: 'View', edit: 'Edit', changes: 'Changes' },
  prettify: 'Prettify',
  editorTitle: {
    subgraph: (name: string) => `${name}@${editedVersion(name)}`,
    schema: 'schema@8f3a2c1',
    added: (name: string, project: SchemaProject) => `${name} · new ${unit(project)}`,
  },
  editor: { editor: 'Schema', tooLarge: 'These changes are too large to show.' },
  details: {
    heading: 'Details',
    title: 'Title',
    titlePlaceholder: 'What is changing',
    description: 'Description',
    descriptionPlaceholder: 'Why, and what reviewers should know',
  },
  tags: { edited: 'Edited', added: 'New' },
  notChanged: (count: number) => `${count} not changed`,
  newSubgraph: (project: SchemaProject) => `New ${unit(project)}`,
  fields: (project: SchemaProject) => ({
    name: 'Name',
    url: 'URL',
    urlHelp: `Where the gateway reaches this ${unit(project)}.`,
  }),
  // Figma draws none of what follows: why the action is off, and how a save ends.
  needsTitle: 'Give the proposal a title first.',
  needsChange: { new: 'Change a schema first.', edit: 'Nothing to save yet.' },
  needsName: (project: SchemaProject) => `Give the new ${unit(project)} a name.`,
  nameTaken: (project: SchemaProject) => `A ${unit(project)} already has this name.`,
  done: { new: 'Draft created', edit: 'Saved. New checks are running.' },
  failedSave: 'The proposal couldn’t be saved. Try again.',
  noAccess: {
    title: 'Proposals',
    message: 'Writing a proposal needs the Modify schema proposals permission.',
  },
};

/** The sentences of a proposal nectar answers, made from its names and counts. */
export const proposalWords = {
  ledes: {
    proposed: (author: string, date: string, edited?: string) =>
      `${author} proposed this on ${date}${edited ? ` and edited it ${edited}` : ''}.`,
    draft: (author: string, date: string) =>
      `${author} started this draft on ${date}. Mark it ready for review when you want other people to look.`,
    awaiting: (who: string, date: string) =>
      `${who} approved this on ${date}. Hive marks it implemented when this target’s schema contains every change.`,
    implemented: (date: string) =>
      `Hive found every change in this target’s schema on ${date}. The proposal is closed and can’t be edited.`,
    canceled: (who: string, date: string) =>
      `${who} canceled this on ${date}. Reopen it to pick the work up again.`,
    composes: (did: string, changes: number, breaking: number) =>
      `${did} It composes${
        changes === 0
          ? '.'
          : breaking === 0
            ? `, and ${
                changes === 1
                  ? 'the one change is'
                  : changes === 2
                    ? 'both changes are'
                    : `all ${numberWord(changes)} changes are`
              } safe.`
            : `, with ${numberWord(breaking)} breaking ${breaking === 1 ? 'change' : 'changes'}.`
      }`,
    doesnt: (did: string, names: readonly string[]) =>
      `${did} ${names.join(' and ')} no longer ${
        names.length === 1 ? 'composes' : 'compose'
      } with the rest.`,
  },
  checks: (ran: number, failed: number) =>
    ran === 0
      ? 'No checks have run on this proposal yet.'
      : `${capital(numberWord(ran))} ${ran === 1 ? 'check' : 'checks'} ran on the latest edit${
          ran > 1 ? ', one for each changed subgraph' : ''
        }. ${
          failed === 0
            ? ran === 1
              ? 'It passed.'
              : ran === 2
                ? 'Both passed.'
                : 'All passed.'
            : ran === 1
              ? 'It failed.'
              : failed === ran
                ? `${ran === 2 ? 'Both' : 'All'} failed.`
                : `${capital(numberWord(failed))} failed.`
        }`,
  stats: {
    breaking: 'Breaking changes',
    dangerous: 'Dangerous changes',
    safe: 'Safe changes',
    subgraphs: 'Subgraphs',
    none: 'none',
    kinds: (count: number) => plural(count, 'kind'),
    inUse: (count: number) => `${count} in use`,
    noUsage: 'no usage',
    of: (total: number) => `of ${total}`,
  },
  subgraph: {
    added: 'Added',
    updated: 'Updated',
    proposed: (commit?: string) => (commit ? `${commit} → proposed` : 'proposed'),
    doesnt: 'doesn’t compose',
    changes: (count: number) => plural(count, 'change'),
    unchanged: (count: number) => `${plural(count, 'subgraph')} didn’t change.`,
  },
  wholeProposal: 'Whole proposal',
  check: {
    failed: 'Failed',
    passed: 'Passed',
    ran: (id: string, when: string) => `${id} · ${when}`,
    didnt: (errors: number) => `Composition failed, ${plural(errors, 'error')}`,
    noChanges: 'No changes',
  },
};

/** The words of the proposals nectar lists. */
export const proposalsWords = {
  composition: { doesnt: 'Doesn’t compose', composes: 'Composes', notYet: 'Not composed yet' },
  head: (ready: number) =>
    `${capital(numberWord(ready))} ${ready === 1 ? 'proposal is' : 'proposals are'} ready for review.`,
  stats: {
    draft: 'not shared yet',
    review: (opened: string) => `oldest opened ${opened}`,
    awaiting: (moved: string) => `approved ${moved}`,
    implemented: (moved: string) => `latest ${moved}`,
  },
};
