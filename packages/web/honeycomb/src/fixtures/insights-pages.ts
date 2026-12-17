import type { StatGroupEntry } from '../components/blocks/stat-group/stat-group';
import { latencyStats, operationBodies, trafficStats } from './insights';

type Four = readonly [string, string, string, string];

// The changes Figma draws are the same on every operation.
const traffic = (values: Four, errors = 'no GraphQL errors'): StatGroupEntry[] => [
  { ...trafficStats[0], value: values[0], change: '↑ 3.1%', caption: 'in this range' },
  { ...trafficStats[1], value: values[1], change: '↑ 3.0%' },
  {
    label: 'Share of traffic',
    value: values[2],
    change: '↑ 0.2 pts',
    tone: 'success',
    caption: 'of all requests here',
  },
  { ...trafficStats[3], value: values[3], change: '↓ 0.01 pts', caption: errors },
];

const latency = (values: Four, failed: string): StatGroupEntry[] =>
  latencyStats.map((stat, index) => ({
    ...stat,
    value: values[index]!,
    ...(index === 3 ? { caption: failed } : {}),
  }));

const share = (label: string, percent: number) => ({
  label,
  value: `${percent}%`,
  share: percent / 100,
});

export type InsightsOperationKind = keyof typeof operationBodies;

/** The operation pages Figma draws, one of each kind, and the query narrowed to one client. */
export const insightsOperationPages = {
  query: {
    hash: '02be',
    name: 'MemberList',
    summary:
      '106.1K requests in the last 7 days from 4 clients, 5.9% of this target’s traffic. Its slowest 1% take 6.93s or more.',
    traffic: traffic(['106.1K', '10.5', '5.9%', '99.94%']),
    latency: latency(['1.43s', '2.48s', '6.93s', '0.06%'], '64 failed requests'),
    clients: [
      share('Hive CLI', 48),
      share('graphql-federation-migration', 29),
      share('partner-portal', 15),
      share('storefront-web', 8),
    ],
  },
  mutation: {
    hash: '4f1c',
    name: 'UpdateProfile',
    summary:
      '8.2K requests in the last 7 days from 2 clients, 0.5% of this target’s traffic. 1.4% of them failed.',
    traffic: traffic(['8.2K', '0.8', '0.5%', '98.6%'], '115 had GraphQL errors'),
    latency: latency(['194ms', '653ms', '2.10s', '1.4%'], '115 failed requests'),
    // Invented: Figma's mutation frame keeps the query's clients.
    clients: [share('storefront-web', 71), share('admin-app', 29)],
  },
  subscription: {
    hash: '91ae',
    name: 'MemberAdded',
    summary: 'A subscription. Hive collects its usage, and that is all for now.',
    traffic: [],
    latency: [],
    clients: [],
  },
};

/** Figma's operation page opened from a client: the query's numbers for that client alone. */
export const insightsOperationForClient = (client: string) => ({
  summary: `12.4K requests in the last 7 days from ${client}, 0.7% of this target’s traffic. Its slowest 1% take 4.87s or more.`,
  traffic: traffic(['12.4K', '1.2', '0.7%', '99.97%']),
  latency: latency(['1.21s', '2.02s', '4.87s', '0.03%'], '4 failed requests'),
  clients: [share(client, 100)],
});

const none = (stats: readonly StatGroupEntry[], zero: number): StatGroupEntry[] =>
  stats.map(({ label }, index) =>
    index < zero
      ? { label, value: '0', change: 'in this range' }
      : { label, value: '–', change: 'no requests' },
  );

/** An operation's stats in a range with no requests for it. */
export const insightsOperationNoRequests = {
  traffic: none(insightsOperationPages.query.traffic, 2),
  latency: none(insightsOperationPages.query.latency, 0),
};

export const insightsPageText = {
  back: 'Insights',
  noUsage: {
    title: 'No operations collected yet',
    text: 'This page fills in once this target reports usage. Set up usage reporting in your gateway or server, then open an operation or a client from Insights.',
  },
  operation: {
    overline: (kind: string, hash: string) => `${kind[0]!.toUpperCase()}${kind.slice(1)} · ${hash}`,
    meta: (kind: string, body: string) => `${kind} · ${body.split('\n').length} lines`,
    run: 'Run',
    more: 'More for this operation',
    copy: 'Copy operation',
    copied: 'Operation copied',
    noRequests: 'No requests for this operation in the last 7 days.',
    changeRange: 'Change range',
    couldntLoad: 'The operation is here, but its numbers couldn’t load.',
    notFound: {
      overline: 'Operation',
      title: 'This operation can’t be found.',
      lede: 'The link may be for another target, or nothing has sent this operation in the time your plan keeps usage data.',
    },
    subscription: {
      lead: 'No subscription insights yet.',
      text: 'Hive only counts this operation’s usage while we work out which insights are useful for subscriptions.',
      link: 'Tell us what you need',
    },
    clients: 'Who sends this operation. Open a client to see everything else it sends.',
    latency: {
      line: 'How long this operation took, by percentile. p99 is the slowest 1 in 100 requests, where users notice first.',
      histogram:
        'How many requests fell in each latency range. Most finish in under half a second; the tail on the right is what p95 and p99 measure.',
      heatmap:
        'When requests were slow, not only how many. Each cell is six hours by a latency range; a lit cell high above the usual band is a rogue request or burst.',
    },
  },
  client: {
    overline: 'Client',
    summary: '146.2K requests in the last 7 days, across 38 operations and 6 versions.',
    couldntLoad: 'This client’s numbers couldn’t load.',
    operations: 38,
    allOperations: 'All 38 operations',
    versions: 6,
    operationsOf: (client: string) => ({
      table: `Operations ${client} sent`,
      description: `Every operation ${client} sent in this range. Open one to see its latency and who else sends it.`,
    }),
  },
};

export const savedFiltersText = {
  title: 'Saved filters',
  lede: 'Six filters on this target. Four are shared with everyone who can see it, and two of those feed alert rules.',
  viewOnly:
    'You can use shared filters but not change them. That needs the “Manage shared saved filters” permission; your own private filters are still yours to edit.',
  summary: 'On this target',
  none: {
    title: 'No saved filters yet',
    text: 'Filter Insights down to the operations, clients or fields you care about, then save the view. Saved filters can be kept private, shared with the target, and used by alert rules.',
    action: 'Go to Insights',
  },
  couldntLoad: {
    lede: 'The filters saved on this target.',
    lead: 'Saved filters couldn’t load.',
    text: 'Nothing was changed.',
    retry: 'Try again',
  },
  saved: (name: string) => `Saved “${name}”`,
  rename: {
    title: (name: string) => `Rename “${name}”`,
    field: 'Name',
    taken: 'Another filter on this target has this name.',
    submit: 'Rename',
    cancel: 'Cancel',
    done: (name: string) => `Renamed to “${name}”`,
  },
  delete: {
    title: (name: string) => `Delete “${name}”?`,
    text: 'It is removed for everyone who can see it. Links to it open Insights with no filter.',
    submit: 'Delete filter',
    cancel: 'Cancel',
    done: (name: string) => `Deleted “${name}”`,
  },
};

/** The same wording as above, made from an operation's, a client's or the saved filters' numbers. */
export const insightsPageWords = {
  operationSummary: (
    requests: string,
    range: string,
    clients: number,
    share: string,
    p99: string,
  ) =>
    `${requests} requests ${range} from ${clients} ${clients === 1 ? 'client' : 'clients'}, ${share} of this target’s traffic. Its slowest 1% take ${p99} or more.`,
  operationNoRequests: (range: string) => `No requests for this operation ${range}.`,
  noClients: (range: string) => `No clients reported operations ${range}.`,
  clientSummary: (requests: string, range: string, operations: number, versions: number) =>
    `${requests} requests ${range}, across ${operations} ${operations === 1 ? 'operation' : 'operations'} and ${versions} ${versions === 1 ? 'version' : 'versions'}.`,
  allOperations: (count: number) => `All ${count} ${count === 1 ? 'operation' : 'operations'}`,
  newest: 'newest',
  oldest: 'oldest still calling',
  savedLede: (count: number, shared: number, alerts: number) =>
    `${count} ${count === 1 ? 'filter' : 'filters'} on this target. ${shared} ${shared === 1 ? 'is' : 'are'} shared with everyone who can see it, and ${alerts} of those feed alert rules.`,
  savedStats: (count: number, shared: number, views: number, top: number, alerts: number) => [
    { label: 'Filters', value: String(count), caption: 'yours and shared' },
    {
      label: 'Shared',
      value: String(shared),
      change: `${count - shared} private`,
      caption: 'visible to everyone here',
    },
    {
      label: 'Views',
      value: String(views),
      change: `${top} on the top filter`,
      caption: 'times a filter was opened',
    },
    { label: 'Used by alerts', value: String(alerts), caption: 'can’t be deleted while in use' },
  ],
  usedBy: (count: number) => `${count} ${count === 1 ? 'alert' : 'alerts'}`,
  filterParts: {
    operations: (count: number) => `${count} ${count === 1 ? 'operation' : 'operations'}`,
    clients: (count: number) => `${count} ${count === 1 ? 'client' : 'clients'}`,
    operationsExcept: (count: number) => `all operations except ${count}`,
    clientsExcept: (count: number) => `all clients except ${count}`,
    everything: 'Every operation',
  },
};
