import type { MenuItems } from '@graphql-hive/honeycomb-primitives';
import type { TableColumn } from '../components/data/table/table';
import { formatCompact } from './charts';
import { formatLatency, insightsOperations, type InsightsOperation } from './insights';

const mostRequests = Math.max(...insightsOperations.map(row => row.requests));

const latencyColumn = (key: 'p90' | 'p95' | 'p99'): TableColumn<InsightsOperation> => ({
  key,
  header: key,
  align: 'end',
  width: 72,
  font: 'code',
  sortable: true,
  value: row => formatLatency(row[key]),
});

const allOperationColumns: TableColumn<InsightsOperation>[] = [
  {
    key: 'name',
    header: 'Operation',
    kind: 'operation',
    sortable: true,
    width: 'minmax(12rem, 1fr)',
    operation: row => ({ hash: row.hash, name: row.name }),
  },
  {
    key: 'kind',
    header: 'Kind',
    width: 90,
    font: 'interface',
    tone: 'secondary',
    value: row => row.kind,
  },
  latencyColumn('p90'),
  latencyColumn('p95'),
  latencyColumn('p99'),
  {
    key: 'failureRate',
    header: 'Failure rate',
    align: 'end',
    width: 96,
    font: 'interface',
    sortable: true,
    tone: row => (row.failureRate >= 0.2 ? 'danger' : 'primary'),
    value: row => `${row.failureRate.toFixed(2)}%`,
  },
  {
    key: 'requests',
    header: 'Requests',
    align: 'end',
    width: 96,
    font: 'interface',
    sortable: true,
    value: row => formatCompact(row.requests),
  },
  {
    key: 'impact',
    header: 'Impact',
    align: 'end',
    width: 88,
    font: 'interface',
    sortable: true,
    value: row => formatCompact(row.impact),
  },
  {
    key: 'traffic',
    header: 'Traffic',
    kind: 'bar',
    width: 140,
    share: row => row.requests / mostRequests,
  },
];

export type OperationsSize = 'full' | 'l' | 'm';

// What Figma's Content / Operations drops as the block narrows.
const dropped: Record<OperationsSize, readonly string[]> = {
  full: [],
  l: ['kind', 'p90'],
  m: ['kind', 'p90', 'p99', 'failureRate', 'impact'],
};

/** The columns of Figma's Content / Operations (view=target) at each block size. */
export const operationColumns = (size: OperationsSize = 'full'): TableColumn<InsightsOperation>[] =>
  allOperationColumns.filter(column => !dropped[size].includes(column.key));

export const operationKey = (row: InsightsOperation): string => `${row.hash}_${row.name}`;

/** An operation that touches one schema field, or that a schema change would break. */
export type FieldOperation = {
  hash: string;
  name: string;
  requests: string;
  /** Its share of the field's requests. */
  ofTotal: string;
  /** The targets that saw it. */
  seenIn: string;
  /** Its share of all traffic. */
  share: string;
  /** Needs variables before it can run, so Run opens a form: "Run…". */
  needsVariables?: boolean;
};

export const fieldOperations: FieldOperation[] = [
  {
    hash: 'a41c',
    name: 'AccountMenu',
    requests: '7.9K',
    ofTotal: '81%',
    seenIn: 'production, staging',
    share: '0.4%',
  },
  {
    hash: '02be',
    name: 'MemberList',
    requests: '1.6K',
    ofTotal: '17%',
    seenIn: 'production',
    share: '0.1%',
    needsVariables: true,
  },
  {
    hash: '77d0',
    name: 'InviteDialog',
    requests: '212',
    ofTotal: '2%',
    seenIn: 'production',
    share: '0.0%',
  },
];

/** Figma's Block / Insights / Client operations: what one client sent, with its share of the client's requests. */
export const clientOperations: FieldOperation[] = [
  { ...fieldOperations[0]!, requests: '61.4K', ofTotal: '42%' },
  { ...fieldOperations[1]!, requests: '44.1K', ofTotal: '30%' },
  { ...fieldOperations[2]!, requests: '12.3K', ofTotal: '8%' },
];

const operationCell: TableColumn<FieldOperation> = {
  key: 'name',
  header: 'Operation',
  kind: 'operation',
  operation: row => ({ hash: row.hash, name: row.name }),
};

const requestsCell = (header: string, width: number): TableColumn<FieldOperation> => ({
  key: 'requests',
  header,
  align: 'end',
  width,
  value: row => row.requests,
});

/** Figma's view=field: the operations that touch one field, each with Run. `endpoint` off disables Run. */
export const fieldOperationColumns = (endpoint = true): TableColumn<FieldOperation>[] => [
  operationCell,
  requestsCell('Reqs', 60),
  {
    key: 'ofTotal',
    header: 'Of total',
    align: 'end',
    width: 60,
    tone: 'tertiary',
    value: row => row.ofTotal,
  },
  {
    key: 'run',
    header: '',
    kind: 'action',
    width: 64,
    action: row => ({
      label: row.needsVariables ? 'Run…' : 'Run',
      disabled: !endpoint,
      onClick: () => undefined,
    }),
  },
];

/** Figma's view=affected: the operations a schema change would break. */
export const affectedOperationColumns: TableColumn<FieldOperation>[] = [
  operationCell,
  { key: 'seenIn', header: 'Seen in', width: 160, tone: 'secondary', value: row => row.seenIn },
  requestsCell('Reqs', 64),
  {
    key: 'share',
    header: 'Share',
    align: 'end',
    width: 56,
    tone: 'secondary',
    value: row => row.share,
  },
];

/** A schema field as the Unused fields tables list it. */
export type FieldRow = {
  name: string;
  type: string;
  subgraph: string;
  requests?: string;
  clients?: string;
  topOperation?: string;
};

export const unusedFields: FieldRow[] = [
  { name: 'User.legacyId', type: 'String', subgraph: 'users' },
  { name: 'Order.legacyTotal', type: 'Int', subgraph: 'orders' },
  { name: 'Product.weightKg', type: 'Float', subgraph: 'products' },
  { name: 'Organization.billingEmail', type: 'String', subgraph: 'users' },
];

export const deprecatedFields: FieldRow[] = [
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
];

const fieldCells: TableColumn<FieldRow>[] = [
  {
    key: 'name',
    header: 'Field',
    kind: 'signature',
    signature: row => ({ name: row.name, type: row.type, tone: 'secondary' }),
  },
  {
    key: 'subgraph',
    header: 'Subgraph',
    kind: 'labels',
    width: 156,
    labels: row => [{ label: row.subgraph, icon: 'package' }],
  },
];

const usageCells: TableColumn<FieldRow>[] = [
  { key: 'requests', header: 'Requests', align: 'end', width: 64, value: row => row.requests },
  {
    key: 'clients',
    header: 'Clients',
    align: 'end',
    width: 64,
    tone: 'secondary',
    value: row => row.clients,
  },
];

/**
 * The columns of Figma's Content / Unused fields tables. Unused fields have no usage to show;
 * deprecated fields show theirs, and the widest block adds the top operation.
 */
export const fieldColumns = (
  layout: 'unused' | 'deprecated-l' | 'deprecated',
): TableColumn<FieldRow>[] =>
  layout === 'unused'
    ? fieldCells
    : [
        ...fieldCells,
        ...usageCells,
        ...(layout === 'deprecated'
          ? [
              {
                key: 'topOperation',
                header: 'Top operation',
                width: 150,
                tone: 'secondary',
                value: (row: FieldRow) => row.topOperation,
              } as const,
            ]
          : []),
      ];

/** A saved filter as the Insights Saved filters page lists it. */
export type SavedFilterRow = {
  id: string;
  name: string;
  /** What it narrows to, in words: "3 operations · last 7 days". */
  filters: string;
  visibility: 'shared' | 'private';
  /** What depends on it, such as an alert. */
  usedBy?: string;
  views: number;
  created: string;
  modified: string;
};

export const savedFilterRows: SavedFilterRow[] = [
  {
    id: 'checkout',
    name: 'Checkout mutations',
    filters: '3 operations · last 7 days',
    visibility: 'shared',
    usedBy: '1 alert',
    views: 84,
    created: '2 Oct 2026',
    modified: '12 Nov 2026',
  },
  {
    id: 'mobile',
    name: 'Mobile clients',
    filters: '2 clients · last 30 days',
    visibility: 'shared',
    views: 61,
    created: '18 Sep 2026',
    modified: '18 Sep 2026',
  },
  {
    id: 'slow',
    name: 'Slow queries, web',
    filters: '1 client · 4 operations · last 24 hours',
    visibility: 'shared',
    usedBy: '1 alert',
    views: 40,
    created: '6 Oct 2026',
    modified: '9 Nov 2026',
  },
  {
    id: 'no-cli',
    name: 'Everything but Hive CLI',
    filters: 'all clients except 1 · last 7 days',
    visibility: 'shared',
    views: 19,
    created: '30 Oct 2026',
    modified: '30 Oct 2026',
  },
  {
    id: 'debugging',
    name: 'My debugging view',
    filters: '1 operation · 2 fields · last hour',
    visibility: 'private',
    views: 6,
    created: '14 Nov 2026',
    modified: '16 Nov 2026',
  },
  {
    id: 'full-name',
    name: 'User.fullName callers',
    filters: '1 field · last 7 days',
    visibility: 'private',
    views: 2,
    created: '15 Nov 2026',
    modified: '15 Nov 2026',
  },
];

export const savedFilterRowsEdge: SavedFilterRow[] = [
  {
    id: 'long',
    name: 'Deprecated fields still in use by the mobile clients and every partner integration',
    filters: '14 clients · 212 operations · 38 fields · all subgraphs except 3 · last 90 days',
    visibility: 'shared',
    usedBy: '12 alerts · 3 dashboards',
    views: 1_204_800,
    created: '30 September 2026',
    modified: '30 November 2026',
  },
  ...savedFilterRows.slice(0, 2),
];

const visibilities = {
  shared: { tone: 'info', label: 'Shared' },
  private: { tone: 'neutral', label: 'Private' },
} as const;

const quiet = (
  key: 'filters' | 'usedBy' | 'created' | 'modified',
  header: string,
  width: number,
): TableColumn<SavedFilterRow> => ({
  key,
  header,
  width,
  font: 'interface',
  tone: 'secondary',
  value: row => row[key] ?? '–',
});

/**
 * The columns of Figma's Content / Saved filters. `menu` gives the steps behind a row's "more"
 * button, such as the one that opens its editor.
 */
export const savedFilterColumns = (
  menu: (row: SavedFilterRow) => MenuItems,
): TableColumn<SavedFilterRow>[] => [
  {
    key: 'name',
    header: 'Name',
    width: 'minmax(12rem, 1fr)',
    font: 'interface',
    value: row => row.name,
  },
  quiet('filters', 'What it filters', 290),
  {
    key: 'visibility',
    header: 'Visibility',
    kind: 'status',
    width: 96,
    status: row => visibilities[row.visibility],
  },
  quiet('usedBy', 'Used by', 88),
  {
    key: 'views',
    header: 'Views',
    align: 'end',
    width: 56,
    font: 'interface',
    tone: 'secondary',
    value: row => formatCompact(row.views),
  },
  quiet('created', 'Created', 96),
  quiet('modified', 'Modified', 96),
  {
    key: 'actions',
    header: '',
    kind: 'action',
    width: 28,
    menu: { label: row => `More for ${row.name}`, items: menu },
  },
];
