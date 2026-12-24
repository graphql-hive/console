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
const whenFormat = new Intl.DateTimeFormat('en-GB', {
  day: 'numeric',
  month: 'short',
  hour: '2-digit',
  minute: '2-digit',
  second: '2-digit',
  timeZone: 'UTC',
});

/** A duration as the pages write it: "212ms", "1.84s". */
export const traceDuration = (ms: number): string =>
  ms >= 1000 ? `${(ms / 1000).toFixed(2)}s` : `${Math.round(ms)}ms`;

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

const names: Partial<Record<TracesListFilter, Record<string, string>>> = {
  status: { ok: 'Ok', error: 'Error' },
  type: { query: 'Query', mutation: 'Mutation', unknown: 'Unknown' },
  operation: { '': 'No name' },
};

export const tracesFiltered = (filters: TracesFilters): boolean =>
  tracesListFilters.some(key => filters[key].length > 0) ||
  tracesTextFilters.some(key => filters[key] !== '') ||
  filters.min !== undefined ||
  filters.max !== undefined ||
  filters.ids.length > 0;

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
