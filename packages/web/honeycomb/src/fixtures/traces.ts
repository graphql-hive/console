import type { TimeSeriesSeriesProps } from '../components/data/time-series/time-series';
import type { DateRangeText } from '../components/filters/date-range-menu/date-range-menu';
import { valueTicks } from './charts';

export type TraceRow = {
  /** The trace ID, whole. The table shows its first eight characters. */
  id: string;
  ok: boolean;
  type: 'query' | 'mutation' | 'unknown';
  /** Empty for a request with no operation name. */
  operation: string;
  client: string;
  /** Every subgraph the request called, the slowest first. */
  subgraphs: string[];
  method: string;
  status: number;
  /** How long it took, in ms. */
  duration: number;
  when: string;
  errorCode?: string;
};

const day = 24 * 60 * 60 * 1000;
const last = Date.UTC(2026, 10, 17, 14, 2, 31);
const whenFormat = new Intl.DateTimeFormat('en-GB', {
  day: 'numeric',
  month: 'short',
  hour: '2-digit',
  minute: '2-digit',
  second: '2-digit',
  timeZone: 'UTC',
});
const when = (secondsAgo: number) => whenFormat.format(last - secondsAgo * 1000).replace(',', '');

/** A duration as the pages write it: "212ms", "1.84s". */
export const traceDuration = (ms: number): string =>
  ms >= 1000 ? `${(ms / 1000).toFixed(2)}s` : `${Math.round(ms)}ms`;

type Drawn = [
  id: string,
  ok: boolean,
  type: TraceRow['type'],
  operation: string,
  client: string,
  subgraphs: string,
  http: string,
  duration: number,
  secondsAgo: number,
];

// The fifteen rows Figma draws. Only the first subgraph of each is drawn: the rest are invented.
const drawn: Drawn[] = [
  [
    '3f9c2a71d04e8b6655c1a0b37e92f41d',
    false,
    'mutation',
    'checkout',
    'web',
    'payments users products inventory',
    'POST 200',
    1840,
    0,
  ],
  [
    'a817e0d2b94c4f13aa0276c5d8e1b309',
    true,
    'query',
    'productPage',
    'web',
    'products reviews inventory',
    'POST 200',
    212,
    1,
  ],
  [
    '5bd2096f17e34c8890ee41a7c20fd65b',
    true,
    'query',
    'productPage',
    'ios',
    'products reviews inventory',
    'POST 200',
    198,
    1,
  ],
  ['c01e77a4', true, 'query', 'accountMenu', 'web', 'users', 'POST 200', 41, 2],
  [
    '92fd3b18',
    false,
    'query',
    'orderHistory',
    'web',
    'users products reviews payments',
    'POST 200',
    5010,
    3,
  ],
  ['0ae64c5d', true, 'query', 'search', 'web', 'products reviews', 'GET 200', 166, 4],
  ['e7730b9f', true, 'mutation', 'addToCart', 'ios', 'inventory products', 'POST 200', 129, 6],
  ['b4c8d210', true, 'query', 'accountMenu', 'android', 'users', 'POST 200', 38, 6],
  ['6d19fa03', false, 'unknown', '', 'unknown', '', 'POST 400', 3, 7],
  ['17c5e88b', true, 'query', 'reviewList', 'web', 'reviews products', 'POST 200', 94, 9],
  [
    'fa02b6d7',
    true,
    'query',
    'productPage',
    'android',
    'products reviews inventory',
    'POST 200',
    204,
    10,
  ],
  ['8e4a1c90', true, 'mutation', 'writeReview', 'ios', 'reviews users', 'POST 200', 151, 11],
  [
    '2c7fd5e1',
    false,
    'mutation',
    'checkout',
    'ios',
    'payments users products inventory',
    'POST 200',
    1710,
    13,
  ],
  ['d35b90f6', true, 'query', 'search', 'web', 'products reviews', 'GET 200', 172, 14],
  [
    '49e1a27c',
    true,
    'query',
    'orderHistory',
    'web',
    'users products reviews payments',
    'POST 200',
    310,
    16,
  ],
];

const hex = '0123456789abcdef';
// A made-up ID that is the same on every load.
const madeUp = (seed: number) =>
  Array.from({ length: 32 }, (_, at) => hex[(seed * 7 + at * 13 + ((seed * at) % 11)) % 16]).join(
    '',
  );

const row = ([
  id,
  ok,
  type,
  operation,
  client,
  subgraphs,
  http,
  duration,
  ago,
]: Drawn): TraceRow => {
  const [method = 'POST', status = '200'] = http.split(' ');
  return {
    id: id.length === 32 ? id : `${id}${madeUp(id.charCodeAt(0)).slice(8)}`,
    ok,
    type,
    operation,
    client,
    subgraphs: subgraphs ? subgraphs.split(' ') : [],
    method,
    status: Number(status),
    duration,
    when: when(ago),
    errorCode: ok ? undefined : status === '400' ? 'BAD_REQUEST' : 'DOWNSTREAM',
  };
};

// Older traces than Figma draws: the same fifteen again and again, a little apart.
const older = Array.from({ length: 185 }, (_, index): TraceRow => {
  const [, ...rest] = drawn[index % drawn.length]!;
  const turn = Math.floor(index / drawn.length) + 1;
  const [ok, type, operation, client, subgraphs, http, duration, ago] = rest;
  return row([
    madeUp(index + 17),
    ok,
    type,
    operation,
    client,
    subgraphs,
    http,
    Math.round(duration * (0.9 + ((index * 7) % 20) / 100)),
    ago + turn * 17,
  ]);
});

/** Every trace the fixtures hold, newest first. */
export const traceRows: TraceRow[] = [...drawn.map(row), ...older];

export type TracesFilters = {
  range: DateRangeText;
  operation: string[];
  client: string[];
  subgraph: string[];
  status: string[];
  type: string[];
  errorCode: string[];
  httpStatus: string[];
  httpMethod: string[];
  host: string;
  route: string;
  url: string;
  /** In ms. Without one, that end is open. */
  min?: number;
  max?: number;
  /** Trace IDs, whole or their first characters. */
  ids: string[];
};

export const noTracesFilters: TracesFilters = {
  range: { from: 'now-7d', to: 'now' },
  operation: [],
  client: [],
  subgraph: [],
  status: [],
  type: [],
  errorCode: [],
  httpStatus: [],
  httpMethod: [],
  host: '',
  route: '',
  url: '',
  ids: [],
};

/** The filters that pick several from a list, in the Filter menu's order. */
export const tracesListFilters = [
  'operation',
  'client',
  'subgraph',
  'status',
  'type',
  'errorCode',
  'httpStatus',
  'httpMethod',
] as const;
export type TracesListFilter = (typeof tracesListFilters)[number];

/** The filters that match what is typed. */
export const tracesTextFilters = ['host', 'route', 'url'] as const;
export type TracesTextFilter = (typeof tracesTextFilters)[number];

// Every trace in the fixtures went to the same place.
const sent = { host: 'api.example.com', route: '/graphql', url: 'https://api.example.com/graphql' };

const read: Record<TracesListFilter, (trace: TraceRow) => readonly string[]> = {
  operation: trace => [trace.operation],
  client: trace => [trace.client],
  subgraph: trace => trace.subgraphs,
  status: trace => [trace.ok ? 'ok' : 'error'],
  type: trace => [trace.type],
  errorCode: trace => (trace.errorCode ? [trace.errorCode] : []),
  httpStatus: trace => [String(trace.status)],
  httpMethod: trace => [trace.method],
};

const names: Partial<Record<TracesListFilter, Record<string, string>>> = {
  status: { ok: 'Ok', error: 'Error' },
  type: { query: 'Query', mutation: 'Mutation', unknown: 'Unknown' },
  operation: { '': 'No name' },
};

/** A list filter's options: every value the fixtures' traces have. */
export const tracesOptions = (key: TracesListFilter) =>
  [...new Set(traceRows.flatMap(read[key]))]
    .sort()
    .map(value => ({ value, label: names[key]?.[value] ?? value }));

export const tracesFiltered = (filters: TracesFilters): boolean =>
  tracesListFilters.some(key => filters[key].length > 0) ||
  tracesTextFilters.some(key => filters[key] !== '') ||
  filters.min !== undefined ||
  filters.max !== undefined ||
  filters.ids.length > 0;

/** The traces the filters leave, newest first. The range changes nothing: the fixtures hold a week. */
export const tracesMatching = (filters: TracesFilters): TraceRow[] =>
  traceRows.filter(
    trace =>
      tracesListFilters.every(
        key =>
          filters[key].length === 0 || read[key](trace).some(value => filters[key].includes(value)),
      ) &&
      tracesTextFilters.every(key => sent[key].includes(filters[key].trim())) &&
      (filters.min === undefined || trace.duration >= filters.min) &&
      (filters.max === undefined || trace.duration <= filters.max) &&
      (filters.ids.length === 0 || filters.ids.some(id => trace.id.startsWith(id.trim()))),
  );

/** The longest duration the Duration filter reaches, in ms. */
export const tracesDurationMax = 30_000;

// The heights of Figma's bars, 221px for 2.4K traces: 42 bars of four hours.
const ok = [
  29, 93, 157, 160, 102, 44, 30, 94, 158, 161, 103, 45, 31, 95, 159, 162, 104, 29, 16, 47, 77, 80,
  56, 14, 17, 48, 78, 81, 57, 15, 34, 98, 162, 165, 90, 32, 35, 99, 163, 166, 91, 33,
];
const failed = [
  4, 2, 2, 2, 2, 4, 2, 2, 2, 2, 4, 2, 2, 2, 2, 4, 2, 2, 2, 2, 4, 2, 2, 2, 2, 4, 2, 24, 58, 18, 4, 2,
  2, 2, 2, 4, 2, 2, 2, 2, 4, 2,
];
const yMax = 2400;
const counts = (heights: readonly number[], share = 1) =>
  heights.map(height => Math.round((height / 221) * yMax * share));

const start = Date.UTC(2026, 10, 11);
const dayFormat = new Intl.DateTimeFormat('en-GB', {
  day: 'numeric',
  month: 'short',
  timeZone: 'UTC',
});
const hourFormat = new Intl.DateTimeFormat('en-GB', {
  day: 'numeric',
  month: 'short',
  hour: '2-digit',
  minute: '2-digit',
  timeZone: 'UTC',
});
const compact = (value: number) =>
  value >= 1000 ? `${Math.round(value / 100) / 10}K` : String(value);

/**
 * Figma's Series / Traces · 7 days: the traces in each four hours, the ones with errors on top.
 * `share` is how much of them the filters leave; the rest is drawn as filtered out.
 */
export const tracesChart = (share?: number): TimeSeriesSeriesProps => ({
  label: 'Traces over time, 11 to 17 Nov',
  kind: 'bars',
  stacked: true,
  series: [
    { label: 'Ok', color: 1, values: counts(ok, share ?? 1) },
    { label: 'Error', color: 'danger', values: counts(failed, share ?? 1) },
    ...(share === undefined
      ? []
      : [
          {
            label: 'Filtered out',
            color: 'track' as const,
            values: ok.map((height, bar) => counts([height + failed[bar]!], 1 - share)[0]!),
          },
        ]),
  ],
  yMax,
  yTicks: valueTicks(yMax, 600, compact),
  xTicks: Array.from({ length: 7 }, (_, index) => ({
    at: index / 7,
    label: dayFormat.format(start + index * day),
  })),
  formatPoint: index => hourFormat.format(start + index * (day / 6)),
  formatValue: compact,
});

export const tracesText = {
  name: 'Traces',
  head: '38.8K traces this week, 5.3% of them with errors.',
  nothingMatchesHead: 'No traces match these filters.',
  lede: 'A trace follows one request through the gateway and every subgraph it called, so you can see where the time went and what failed.',
  docs: 'How tracing works',
  chart: 'Traces over time',
  chartMeta: '4 hours per bar',
  block: 'Traces',
  columns: {
    trace: 'Trace',
    result: 'Result',
    operation: 'Operation',
    client: 'Client',
    subgraphs: 'Subgraphs',
    http: 'HTTP',
    duration: 'Duration',
    when: 'When',
  },
  ok: 'Ok',
  error: 'Error',
  noName: 'No name',
  typeLetters: { query: 'Q', mutation: 'M', unknown: 'U' },
  showing: (count: number) => `Showing the latest ${count}`,
  showingAll: (count: number) => `Showing all ${count}`,
  loadMore: 'Load more',
  nothingMatches: 'No traces match these filters.',
  clear: 'Clear filters',
  couldntLoad: 'This target’s traces couldn’t load.',
  filters: {
    operation: 'Operation',
    client: 'Client',
    subgraph: 'Subgraph',
    status: 'Status',
    duration: 'Duration',
    type: 'Operation type',
    errorCode: 'Error code',
    ids: 'Trace ID',
    httpStatus: 'HTTP status',
    httpMethod: 'HTTP method',
    host: 'HTTP host',
    route: 'HTTP route',
    url: 'HTTP URL',
  },
  many: {
    operation: 'operations',
    client: 'clients',
    subgraph: 'subgraphs',
    status: 'statuses',
    type: 'types',
    errorCode: 'error codes',
    httpStatus: 'statuses',
    httpMethod: 'methods',
  },
  nothingListed: 'Nothing matches.',
  durationLabels: { min: 'Min (ms)', max: 'Max (ms)' },
  idsPlaceholder: 'Paste or type trace IDs',
  clearAll: 'Clear all',
  removeId: (id: string) => `Remove ${id}`,
  manyIds: (count: number) => `${count} IDs`,
  empty: {
    title: 'No traces yet',
    text: 'Turn on tracing in your gateway, and the requests it traces show up here. The gateway needs an access token that can report traces.',
    action: 'Create an access token',
    docs: 'How to set up tracing',
    fileName: 'gateway.config.ts',
    copy: 'Copy',
    copied: 'Copied',
    config: [
      "import { defineConfig } from '@graphql-hive/gateway';",
      "import { hiveTracingSetup } from '@graphql-hive/plugin-opentelemetry/setup';",
      "import { AsyncLocalStorageContextManager } from '@opentelemetry/context-async-hooks';",
      '',
      'hiveTracingSetup({',
      '  contextManager: new AsyncLocalStorageContextManager(),',
      '  target: process.env.HIVE_TRACING_TARGET,',
      '  accessToken: process.env.HIVE_TRACING_ACCESS_TOKEN,',
      '});',
      '',
      'export const gatewayConfig = defineConfig({',
      '  openTelemetry: { traces: true },',
      '});',
    ],
  },
  off: {
    title: 'Tracing isn’t on for this organization.',
    lede: 'A trace shows what happened inside one request: every step, how long it took and where it failed. Ask support to turn tracing on.',
    support: 'Contact support',
  },
};

const number = new Intl.NumberFormat('en-US');

/** The Duration chip's value: "≥ 20,000 ms", "≤ 5,000 ms", "500 to 5,000 ms". */
export const tracesDurationLabel = (min: number | undefined, max: number | undefined): string =>
  min !== undefined && max !== undefined
    ? `${number.format(min)} to ${number.format(max)} ms`
    : min !== undefined
      ? `≥ ${number.format(min)} ms`
      : `≤ ${number.format(max ?? 0)} ms`;

/** When a trace started, as the table writes it: "17 Nov 14:02:31". */
export const traceWhen = (moment: string) => whenFormat.format(new Date(moment)).replace(',', '');

/** The values Status and Operation type pick from, whatever the traces hold. */
export const tracesFixedOptions = {
  status: ['error', 'ok'],
  type: ['mutation', 'query', 'unknown'],
} as const;

/** A list filter's options, from the values a target's traces have. */
export const tracesOptionsOf = (key: TracesListFilter, values: readonly string[]) =>
  values.map(value => ({ value, label: names[key]?.[value] ?? value }));

/** The head of Traces for the range: how many, and how many of them with errors. */
export const tracesHead = (total: number, failed: number) =>
  total === 0
    ? 'No traces in this range.'
    : `${compact(total)} trace${total === 1 ? '' : 's'} in this range, ${
        failed === 0
          ? 'none of them with errors'
          : `${Math.round((failed / total) * 1000) / 10}% of them with errors`
      }.`;

export const tracesSeriesNames = { ok: 'Ok', error: 'Error', out: 'Filtered out' };

export const tracesChartLabel = (from: string, to: string) => `Traces over time, ${from} to ${to}`;

/** Under the chart: how long each bar covers. */
export const tracesChartMeta = (minutes: number) =>
  minutes >= 1440
    ? `${minutes / 1440 === 1 ? '1 day' : `${Math.round(minutes / 1440)} days`} per bar`
    : minutes >= 60
      ? `${minutes / 60 === 1 ? '1 hour' : `${Math.round(minutes / 60)} hours`} per bar`
      : `${Math.round(minutes)} min per bar`;

export const tracesCount = compact;
