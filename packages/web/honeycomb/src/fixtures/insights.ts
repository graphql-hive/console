import { chartStart, requestsHourly } from './charts';
import { plural } from './labels';

// A small seeded generator, so every load draws the same numbers.
const seeded = (seed: number) => () => {
  seed = (seed * 1_664_525 + 1_013_904_223) % 4_294_967_296;
  return seed / 4_294_967_296;
};

const hour = 60 * 60 * 1000;

/** Latency as the Insights page words it: "67ms", "1.08s". */
export const formatLatency = (ms: number): string =>
  ms < 1000 ? `${Math.round(ms)}ms` : `${(ms / 1000).toFixed(2)}s`;

/** Latency for an axis: "5s". */
export const formatSeconds = (ms: number): string => (ms === 0 ? '0' : `${ms / 1000}s`);

export const insightsHead = {
  title:
    '1.8M requests this week, 99.46% of them successful. Latency is the story: p99 sits at 6.7s, mostly from schema check mutations.',
  lede: 'Insights shows every operation clients sent to the default graph in production: how often, how fast, and who sent it. Data comes from usage reporting in your gateway or server.',
  docs: 'How usage reporting works',
  compared: 'Compared with 3–9 Nov · Updated 2 min ago',
};

export const trafficStats = [
  { label: 'Requests', value: '1.8M', change: '↑ 4.2%', tone: 'success', caption: 'total served' },
  { label: 'Per minute', value: '177', change: '↑ 4.1%', tone: 'success', caption: 'average RPM' },
  {
    label: 'Operations',
    value: '311',
    change: '6 new',
    tone: 'neutral',
    caption: 'distinct, by hash',
  },
  {
    label: 'Success rate',
    value: '99.46%',
    change: '↓ 0.02 pts',
    tone: 'danger',
    caption: 'no GraphQL errors',
  },
] as const;

export const latencyStats = [
  {
    label: 'p90',
    value: '1.14s',
    change: '↓ 40ms',
    tone: 'success',
    caption: '9 in 10 are faster',
  },
  {
    label: 'p95',
    value: '2.47s',
    change: '↑ 120ms',
    tone: 'danger',
    caption: '19 in 20 are faster',
  },
  { label: 'p99', value: '6.72s', change: '↑ 1.3s', tone: 'danger', caption: 'slowest 1%' },
  {
    label: 'Failure rate',
    value: '0.54%',
    change: '↑ 0.02 pts',
    tone: 'danger',
    caption: '9.7K failed requests',
  },
] as const;

/** The hour the week's traffic peaked: 13 Nov 14:00. */
export const requestsPeak = 62;

/** The week's requests in six-hour buckets, for bars. */
export const requestsSixHourly = Array.from({ length: 28 }, (_, at) =>
  requestsHourly.requests.slice(at * 6, at * 6 + 6).reduce((sum, value) => sum + value, 0),
);

/** p75 to p99 latency in ms, one point every two hours from 11 Nov 01:00, with one slow spike. */
export const latencyPercentiles = (() => {
  const random = seeded(41);
  const points = 84;
  const spike = 34;
  const p99 = Array.from({ length: points }, (_, index) =>
    index === spike ? 17_200 : Math.round(4800 + random() * 3900),
  );
  const p95 = p99.map((value, index) =>
    index === spike ? 4900 : Math.round(1500 + value * 0.12 + random() * 700),
  );
  const p90 = p95.map(value => Math.round(600 + value * 0.12 + random() * 300));
  const p75 = p90.map(value => Math.round(200 + value * 0.2 + random() * 120));
  return {
    start: chartStart + hour,
    step: 2 * hour,
    spike,
    series: [
      { label: 'p75', color: 2, values: p75 },
      { label: 'p90', color: 3, values: p90 },
      { label: 'p95', color: 4, values: p95 },
      { label: 'p99', color: 5, values: p99 },
    ] as const,
  };
})();

/** The week's failed requests in the same six-hour buckets. */
export const failedSixHourly = Array.from({ length: 28 }, (_, at) =>
  requestsHourly.failed.slice(at * 6, at * 6 + 6).reduce((sum, value) => sum + value, 0),
);

/**
 * How many requests took how long, as Figma draws it: 14 ranges that widen to the right, each
 * named by where it ends in ms, with the percentiles in ranges from the left.
 */
export const latencyHistogram = {
  ends: [50, 100, 200, 300, 400, 500, 750, 1000, 1500, 2000, 3000, 5000, 7500, 10_000],
  counts: [53, 240, 560, 640, 426, 240, 160, 107, 80, 67, 40, 27, 16, 11].map(
    count => count * 1000,
  ),
  markers: [
    { at: 7.87, label: 'p90', color: 3 },
    { at: 9.49, label: 'p95', color: 4 },
    { at: 11.96, label: 'p99', color: 5 },
  ] as const,
};

/** Where the lowest heatmap row starts, in ms. Each row doubles the latency of the one below. */
export const heatRowFrom = 8;

/** How many requests the fullest heatmap cell holds. */
export const heatCellPeak = 4200;

/** Figma's Content / Error codes: the share of one field's errors by GraphQL error code. */
export const errorCodeShares = [
  { label: 'BAD_USER_INPUT', value: '82%', share: 0.82 },
  { label: 'UNAUTHENTICATED', value: '18%', share: 0.18 },
];

export const clientShares = [
  { label: 'Hive CLI', value: '41%', share: 0.41 },
  { label: 'graphql-federation-migration', value: '26%', share: 0.26 },
  { label: 'partner-portal', value: '10%', share: 0.1 },
  { label: 'storefront-web', value: '8%', share: 0.08 },
  { label: '16 others', value: '10%', share: 0.1, muted: true },
  { label: 'unknown', value: '5%', share: 0.05, muted: true },
];

export const clientVersionShares = [
  { label: 'Hive CLI', detail: '0.44.2', sub: '3 older versions', value: '41%', share: 0.41 },
  {
    label: 'graphql-federation-migration',
    detail: '1.8.0',
    sub: '1 older version',
    value: '26%',
    share: 0.26,
  },
  { label: 'partner-portal', detail: '2.1.3', value: '10%', share: 0.1 },
  {
    label: 'storefront-web',
    detail: '3.0.0-beta.4',
    sub: '5 older versions',
    value: '8%',
    share: 0.08,
  },
  { label: '16 others', value: '10%', share: 0.1, muted: true },
  { label: 'unknown', value: '5%', share: 0.05, muted: true },
];

/** The heads of the Insights pages that list every operation and every client. */
export const insightsListHeads = {
  operations: {
    title: '311 operations ran in the last 7 days, 6 of them new.',
    lede: 'Every operation clients sent to the default graph in production, with how often it ran, how fast it was and how much it matters. Open one to see its text, its clients and its latency.',
  },
  clients: {
    title: '21 clients sent requests in the last 7 days. Hive CLI sent 41% of them.',
    lede: 'Every client that sent an operation to the default graph in production, by share of requests. A client is named by the name and version it sends with each request. Open one to see its operations and versions.',
  },
  nothing: 'No requests matched this filter in the last 7 days.',
  couldntLoad: { title: 'Insights', lede: 'This target’s numbers couldn’t load.' },
  search: 'Find an operation',
  noOperation: (query: string) => `No operation has “${query}” in its name or hash.`,
};

export type InsightsClient = {
  name: string;
  /** The newest version that sent a request. */
  version: string;
  /** How many older versions still send requests. */
  older: number;
  /** Of the target's requests, from 0 to 1. */
  share: number;
};

// The eight Figma draws, then invented ones up to the 21 the page counts.
export const insightsClients: InsightsClient[] = (
  [
    ['Hive CLI', '0.44.2', 3, 0.41],
    ['graphql-federation-migration', '1.8.0', 1, 0.26],
    ['partner-portal', '2.1.3', 0, 0.1],
    ['storefront-web', '3.0.0-beta.4', 5, 0.08],
    ['admin-app', '2.14.0', 2, 0.032],
    ['web', '8.3.1', 4, 0.026],
    ['partner-gateway', '1.2.0', 0, 0.021],
    ['docs-site', '4.0.2', 1, 0.017],
    ['mobile-ios', '5.2.1', 6, 0.014],
    ['mobile-android', '5.2.0', 6, 0.011],
    ['checkout-service', '0.31.0', 0, 0.009],
    ['billing-worker', '0.9.4', 1, 0.006],
    ['search-indexer', '1.6.0', 0, 0.005],
    ['notification-service', '0.18.2', 2, 0.004],
    ['reporting-jobs', '2.0.1', 0, 0.004],
    ['status-page', '1.1.0', 0, 0.003],
    ['support-tools', '0.7.3', 1, 0.003],
    ['storybook', '9.0.0', 0, 0.002],
    ['load-tests', '0.3.0', 0, 0.002],
    ['schema-linter', '1.0.4', 0, 0.001],
    ['cron-cleanup', '0.2.1', 0, 0.001],
  ] as const
).map(([name, version, older, share]) => ({ name, version, older, share }));

export type InsightsOperation = {
  hash: string;
  name: string;
  kind: 'query' | 'mutation' | 'subscription';
  /** In ms. */
  p90: number;
  p95: number;
  p99: number;
  /** In percent. */
  failureRate: number;
  requests: number;
  impact: number;
};

const drawn: InsightsOperation[] = [
  ['be42', 'LatestSchemaVersion', 'query', 67, 100, 410, 0, 342_700, 18_500],
  ['d400', 'CoordinateStats', 'query', 510, 656, 1080, 0, 292_900, 85_500],
  ['4953', 'schemaPublish', 'mutation', 194, 653, 2100, 0.02, 164_900, 21_100],
  ['9d53', 'ContractVersions', 'query', 1430, 2480, 6930, 0.06, 106_100, 92_500],
  ['782b', 'schemaPublish', 'mutation', 758, 882, 2630, 0, 90_400, 43_200],
  ['7ff8', 'CLI_SchemaCheckMutation', 'mutation', 5480, 8760, 20_910, 0.22, 79_800, 226_700],
  ['3d44', 'myTokenInfo', 'query', 14, 26, 75, 0, 60_700, 849],
  ['97eb', 'myTokenInfo', 'query', 12, 21, 73, 0, 57_500, 690],
].map(([hash, name, kind, p90, p95, p99, failureRate, requests, impact]) => ({
  hash,
  name,
  kind,
  p90,
  p95,
  p99,
  failureRate,
  requests,
  impact,
})) as InsightsOperation[];

const moreNames = [
  'TargetOverview',
  'SchemaChecks',
  'OperationsList',
  'ClientStats',
  'MemberList',
  'schemaCheck',
  'AlertChannels',
  'ProjectSettings',
  'updateTargetValidation',
  'AuditLogExport',
];

/** The 311 operations the page counts: the eight Figma draws, then generated ones. */
export const insightsOperations: InsightsOperation[] = (() => {
  const random = seeded(43);
  const rows = [...drawn];
  let requests = 57_000;
  for (let index = 0; rows.length < 311; index++) {
    requests = Math.max(1, Math.round(requests * (0.955 + random() * 0.04)));
    const name = moreNames[index % moreNames.length]!;
    const p90 = Math.round(10 + random() ** 3 * 2400);
    const p95 = Math.round(p90 * (1.2 + random() * 0.6));
    rows.push({
      hash: Math.floor(random() * 65_536)
        .toString(16)
        .padStart(4, '0'),
      name,
      kind: /^[a-z]/.test(name) ? 'mutation' : 'query',
      p90,
      p95,
      p99: Math.round(p95 * (1.8 + random() * 1.4)),
      failureRate: random() < 0.1 ? Math.round(random() * 30) / 100 : 0,
      requests,
      impact: Math.round((requests * p95) / 3200),
    });
  }
  return rows;
})();

/** Figma's Block / Insights / Versions: one client's requests by the version that sent them. */
export const versionShares = [
  { label: '2.4.1', sub: 'newest', value: '41%', share: 0.41 },
  { label: '2.4.0', value: '33%', share: 0.33 },
  { label: '2.3.2', value: '14%', share: 0.14 },
  { label: '2.1.0', sub: 'oldest still calling', value: '8%', share: 0.08 },
];

/** Figma's Block / Insights / Operation: the text of one operation, by kind. */
export const operationBodies = {
  query: `query MemberList($organizationSlug: String!) {
  organization(slug: $organizationSlug) {
    members {
      id
      fullName
    }
  }
}`,
  mutation: `mutation UpdateProfile($input: UpdateMeInput!) {
  updateMe(input: $input) {
    id
    fullName
  }
}`,
  subscription: `subscription MemberAdded($organizationSlug: String!) {
  memberAdded(organizationSlug: $organizationSlug) {
    id
    fullName
  }
}`,
};

/** The same wording as above, made from a target's numbers. */
export const insightsWords = {
  /** "in the last 7 days", or "from 2026-11-10 to 2026-11-16" for typed days. */
  inRange: (label: string) =>
    label.startsWith('Last') ? `in the ${label.toLowerCase()}` : `from ${label}`,
  title: (requests: string, success: string, p99: string, range: string) =>
    `${requests} requests ${range}, ${success} of them successful. The slowest 1% take ${p99} or more.`,
  lede: (target: string) =>
    `Insights shows every operation clients sent to the default graph in ${target}: how often, how fast, and who sent it. Data comes from usage reporting in your gateway or server.`,
  compared: (period: string) => `Compared with ${period}`,
  notCompared: 'Nothing earlier to compare with',
  operationsTitle: (count: number, range: string) =>
    `${count} ${count === 1 ? 'operation' : 'operations'} ran ${range}.`,
  operationsLede: (target: string) =>
    `Every operation clients sent to the default graph in ${target}, with how often it ran, how fast it was and how much it matters. Open one to see its text, its clients and its latency.`,
  clientsTitle: (count: number, range: string, top?: { name: string; share: string }) =>
    `${count} ${count === 1 ? 'client' : 'clients'} sent requests ${range}.${top ? ` ${top.name} sent ${top.share} of them.` : ''}`,
  clientsLede: (target: string) =>
    `Every client that sent an operation to the default graph in ${target}, by share of requests. A client is named by the name and version it sends with each request. Open one to see its operations and versions.`,
  nothing: (range: string) => `No requests matched this filter ${range}.`,
  allClients: (count: number) => `All ${count} ${count === 1 ? 'client' : 'clients'}`,
  others: (count: number) => `${count} ${count === 1 ? 'other' : 'others'}`,
  olderVersions: (count: number) => `${count} older ${count === 1 ? 'version' : 'versions'}`,
  mostFrequent: (count: number) => `Showing the ${count} most frequent in the selected date range.`,
  before: (count: number) => `${count} before`,
  failed: (count: string) => `${count} failed requests`,
  retention: (plan: string, days: number) =>
    `Your ${plan} plan keeps the last ${days} days of usage data.`,
  chart: {
    requests: (period: string) => `Requests over time, ${period}`,
    percentiles: (period: string) => `Latency by percentile, ${period}`,
    histogram: (period: string) => `Requests by how long they took, ${period}`,
    heatmap: (period: string) => `Latency against time, ${period}`,
    peak: (when: string) => `Peak · ${when}`,
    peakDetail: (count: string, span: string) => `${count} requests ${span}`,
    perMinute: 'a minute',
    inSpan: (span: string) => `in ${span}`,
    eachBar: (span: string) => `Each bar is ${span}.`,
    cell: (when: string, span: string, latency: string, count: string) =>
      `${when}, ${span} · ${latency} · ${count} requests`,
    histogramNote:
      'Requests per latency range. Ranges widen to the right so the tail stays readable.',
    heatmapNote: 'Stronger cells hold more requests. Each row is a latency range.',
    noTraces: 'This target doesn’t send traces, so a cell can’t be opened.',
    series: { requests: 'Requests', failed: 'Failed' },
    span: (count: number, unit: 'day' | 'hour' | 'minute') => plural(count, unit),
    band: (from: string, to: string | undefined) =>
      to === undefined ? `${from} or more` : `${from} to ${to}`,
  },
};
