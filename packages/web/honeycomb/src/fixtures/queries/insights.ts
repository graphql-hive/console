import { graphql } from '../__generated__';
import type {
  InsightsBarQuery,
  InsightsPreviousQuery,
  InsightsQuery,
  OperationStatsFilterInput,
} from '../__generated__/graphql';
import type { StatGroupEntry } from '../../components/blocks/stat-group/stat-group';
import type { BarEntry } from '../../components/data/bars/bars';
import type {
  TimeSeriesCell,
  TimeSeriesHeatmapProps,
  TimeSeriesProps,
  TimeSeriesSeriesProps,
} from '../../components/data/time-series/time-series';
import type { DateRangeText } from '../../components/filters/date-range-menu/date-range-menu';
import { formatCompact, formatDay, formatTime, valueTicks } from '../charts';
import { rangeLabel } from '../dates';
import {
  formatLatency,
  insightsWords,
  latencyStats,
  trafficStats,
  type InsightsOperation,
} from '../insights';
import { insightsPageWords } from '../insights-pages';
import { movedWords, planNames } from '../labels';
import type { FieldOperation } from '../tables';
import { periodLabel } from './dashboard';
import { timeOf } from './format';

/**
 * A target's traffic in a period, narrowed by the Insights filters: the totals, the charts, and
 * the operations and clients behind them.
 */
export const InsightsDocument = graphql(`
  query Insights(
    $target: TargetReferenceInput!
    $period: DateRangeInput!
    $filter: OperationStatsFilterInput
    $points: Int!
    $latencyPoints: Int!
    $bars: Int!
  ) {
    target(reference: $target) {
      id
      slug
      operationsStats(period: $period, filter: $filter) {
        totalRequests
        totalFailures
        totalOperations
        duration {
          p75
          p90
          p95
          p99
        }
        requestsOverTime(resolution: $points) {
          date
          value
        }
        failuresOverTime(resolution: $points) {
          date
          value
        }
        requestBars: requestsOverTime(resolution: $bars) {
          date
          value
        }
        failureBars: failuresOverTime(resolution: $bars) {
          date
          value
        }
        durationOverTime(resolution: $latencyPoints) {
          date
          duration {
            p75
            p90
            p95
            p99
          }
        }
        durationHistogram {
          from
          to
          count
        }
        durationHeatmap(resolution: $bars) {
          bands
          columns {
            date
            counts
          }
        }
        operations {
          edges {
            node {
              id
              name
              operationHash
              kind
              count
              countOk
              percentage
              duration {
                p90
                p95
                p99
              }
            }
          }
        }
        clients {
          edges {
            node {
              name
              count
              percentage
              versions {
                version
                count
                percentage
              }
            }
          }
        }
      }
    }
  }
`);

/** The same totals for the period before, apart because retention may refuse it. */
export const InsightsPreviousDocument = graphql(`
  query InsightsPrevious(
    $target: TargetReferenceInput!
    $period: DateRangeInput!
    $filter: OperationStatsFilterInput
  ) {
    target(reference: $target) {
      id
      operationsStats(period: $period, filter: $filter) {
        totalRequests
        totalFailures
        totalOperations
        duration {
          p75
          p90
          p95
          p99
        }
      }
    }
  }
`);

/**
 * What the Insights bar offers: every operation and client of the period, and how far back the
 * organization's plan keeps usage.
 */
export const InsightsBarDocument = graphql(`
  query InsightsBar(
    $organizationSlug: String!
    $target: TargetReferenceInput!
    $period: DateRangeInput!
  ) {
    organizationBySlug(organizationSlug: $organizationSlug) {
      id
      plan
      usageRetentionInDays
    }
    target(reference: $target) {
      id
      operationsStats(period: $period) {
        totalRequests
        operations {
          edges {
            node {
              id
              name
              operationHash
              kind
              percentage
            }
          }
        }
        clients {
          edges {
            node {
              name
            }
          }
        }
      }
    }
  }
`);

/** One operation's text. Its numbers are `InsightsDocument` narrowed to it. */
export const InsightsOperationDocument = graphql(`
  query InsightsOperation($target: TargetReferenceInput!, $hash: ID!) {
    target(reference: $target) {
      id
      operation(hash: $hash) {
        hash
        name
        type
        body
      }
    }
  }
`);

export type InsightsFilterValues = {
  operations: readonly string[];
  clients: readonly string[];
  field: string;
  range: DateRangeText;
};

const minute = 60_000;
const hour = 60 * minute;
const day = 24 * hour;
const units: Record<string, number> = {
  m: minute,
  h: hour,
  d: day,
  w: 7 * day,
  M: 30 * day,
  y: 365 * day,
};

// "now", "now-7d" or "2026-11-10" as a moment, counted from the clock nectar answers on.
const momentOf = (text: string, now: Date, end: boolean): number | undefined => {
  const typed = text.trim();
  if (typed === 'now') {
    return now.getTime();
  }
  const math = /^now-(\d+)([mhdwMy])$/.exec(typed);
  if (math) {
    return now.getTime() - Number(math[1]) * units[math[2]!]!;
  }
  const date = /^(\d{4})-(\d{2})-(\d{2})$/.exec(typed);
  if (date) {
    const made = Date.UTC(Number(date[1]), Number(date[2]) - 1, Number(date[3]));
    return Number.isNaN(made) ? undefined : made + (end ? day : 0);
  }
  return undefined;
};

export type Period = { from: string; to: string };

/** The bar's range as the API takes a period. A range nobody can read is the last seven days. */
export function periodOf(range: DateRangeText, now: Date): Period {
  const to = momentOf(range.to, now, true) ?? now.getTime();
  const from = momentOf(range.from, now, false);
  return {
    from: new Date(from !== undefined && from < to ? from : to - 7 * day).toISOString(),
    to: new Date(Math.min(to, now.getTime())).toISOString(),
  };
}

/** The period of the same length that ends where this one starts. */
export function periodBefore(period: Period): Period {
  const from = new Date(period.from).getTime();
  const to = new Date(period.to).getTime();
  return { from: new Date(from - (to - from)).toISOString(), to: period.from };
}

const length = (period: Period) => new Date(period.to).getTime() - new Date(period.from).getTime();

/** How finely the charts are asked for: about a point an hour, between a day's and a week's worth. */
export function resolutionOf(period: Period) {
  const points = Math.max(24, Math.min(168, Math.round(length(period) / hour)));
  return { points, latencyPoints: Math.max(12, Math.round(points / 2)), bars: 28 };
}

/** The bar's filters as the API takes them. */
export const filterOf = (
  filters: Pick<InsightsFilterValues, 'operations' | 'clients' | 'field'>,
): OperationStatsFilterInput => ({
  operationIds: filters.operations.length > 0 ? [...filters.operations] : undefined,
  clientVersionFilters:
    filters.clients.length > 0 ? filters.clients.map(clientName => ({ clientName })) : undefined,
  schemaCoordinates: filters.field.trim() ? [filters.field.trim()] : undefined,
});

/** "in the last 7 days": the range in a sentence. */
export const rangeWords = (range: DateRangeText) => insightsWords.inRange(rangeLabel(range));

type Stats = NonNullable<InsightsQuery['target']>['operationsStats'];
type Totals = NonNullable<InsightsPreviousQuery['target']>['operationsStats'];

const percent = (share: number, digits: number) => `${(share * 100).toFixed(digits)}%`;
const share = (percentage: number) =>
  `${percentage > 0 && percentage < 2 ? percentage.toFixed(1) : Math.round(percentage)}%`;
const failureRate = (totals: { totalRequests: number; totalFailures: number }) =>
  totals.totalRequests > 0 ? totals.totalFailures / totals.totalRequests : 0;
const perMinute = (requests: number, period: Period) => {
  const rate = requests / (length(period) / minute);
  return rate >= 100 ? String(Math.round(rate)) : rate.toFixed(1);
};

const moved = (now: number, before: number | undefined) =>
  before === undefined || before === 0
    ? undefined
    : {
        change: movedWords.by(now / before - 1 >= 0, percent(Math.abs(now / before - 1), 1)),
        tone: now < before ? ('danger' as const) : ('success' as const),
      };

const slower = (now: number, before: number | undefined) =>
  before === undefined
    ? undefined
    : {
        change: movedWords.by(now - before >= 0, formatLatency(Math.abs(now - before))),
        tone: now > before ? ('danger' as const) : ('success' as const),
      };

const none = { change: undefined, tone: undefined };

/** The Traffic tray: the period's four numbers, each against the period before when there is one. */
export function toTrafficStats(
  now: Stats | undefined,
  before: Totals | undefined,
  period: Period,
): StatGroupEntry[] {
  if (!now) {
    return [];
  }
  const earlier = before && before.totalRequests > 0 ? before : undefined;
  const points = earlier && (failureRate(earlier) - failureRate(now)) * 100;
  const change = moved(now.totalRequests, earlier?.totalRequests);
  const traffic: StatGroupEntry[] = [
    { ...trafficStats[0], value: formatCompact(now.totalRequests), ...none, ...change },
    { ...trafficStats[1], value: perMinute(now.totalRequests, period), ...none, ...change },
    {
      ...trafficStats[2],
      value: String(now.totalOperations),
      change: earlier ? insightsWords.before(earlier.totalOperations) : undefined,
      tone: 'neutral',
    },
    {
      ...trafficStats[3],
      value: percent(1 - failureRate(now), 2),
      change:
        points === undefined
          ? undefined
          : movedWords.by(points >= 0, movedWords.points(Math.abs(points).toFixed(2))),
      tone: points === undefined ? undefined : points < 0 ? 'danger' : 'success',
    },
  ];
  return traffic;
}

/** The Latency & errors tray, against the period before when there is one. */
export function toLatencyStats(now: Stats | undefined, before: Totals | undefined) {
  if (!now) {
    return [];
  }
  const earlier = before && before.totalRequests > 0 ? before : undefined;
  const points = earlier && (failureRate(now) - failureRate(earlier)) * 100;
  const keys = ['p90', 'p95', 'p99'] as const;
  return [
    ...keys.map(
      (key, index): StatGroupEntry => ({
        ...latencyStats[index]!,
        value: formatLatency(now.duration[key]),
        ...none,
        ...slower(now.duration[key], earlier?.duration[key]),
      }),
    ),
    {
      ...latencyStats[3],
      value: percent(failureRate(now), 2),
      change:
        points === undefined
          ? undefined
          : movedWords.by(points >= 0, movedWords.points(Math.abs(points).toFixed(2))),
      tone: points === undefined ? undefined : points > 0 ? 'danger' : 'success',
      caption: insightsWords.failed(formatCompact(now.totalFailures)),
    } satisfies StatGroupEntry,
  ];
}

/** The page's headline, made from the period's numbers. */
export const toInsightsTitle = (now: Stats | undefined, range: DateRangeText) =>
  now
    ? insightsWords.title(
        formatCompact(now.totalRequests),
        percent(1 - failureRate(now), 2),
        formatLatency(now.duration.p99),
        rangeWords(range),
      )
    : '';

/** What the numbers are compared with, for the bar's end. */
export const toCompared = (period: Period, before: Totals | undefined) =>
  before && before.totalRequests > 0
    ? insightsWords.compared(periodLabel(periodBefore(period)))
    : insightsWords.notCompared;

/** The operations as the Insights tables list them. Impact is requests by how slow they are. */
export const toOperationRows = (now: Stats | undefined): InsightsOperation[] =>
  (now?.operations.edges ?? []).map(({ node }) => ({
    hash: node.operationHash,
    name: node.name,
    kind: node.kind as InsightsOperation['kind'],
    p90: node.duration.p90,
    p95: node.duration.p95,
    p99: node.duration.p99,
    failureRate: node.count > 0 ? ((node.count - node.countOk) / node.count) * 100 : 0,
    requests: node.count,
    impact: Math.round((node.count * node.duration.p95) / 3200),
  }));

type ClientNode = Stats['clients']['edges'][number]['node'];

const newestOf = (client: ClientNode) =>
  [...client.versions].sort((a, b) =>
    b.version.localeCompare(a.version, undefined, { numeric: true }),
  )[0];

/** Every client by its share, one bar a client or one a client's newest version. */
export const toClientBars = (
  now: Stats | undefined,
  grouping: string,
): (BarEntry & { label: string })[] =>
  (now?.clients.edges ?? []).map(({ node: client }) => {
    const newest = newestOf(client);
    const older = client.versions.length - 1;
    return grouping === 'versions'
      ? {
          label: client.name,
          detail: newest?.version,
          value: share(newest?.percentage ?? 0),
          share: (newest?.percentage ?? 0) / 100,
        }
      : {
          label: client.name,
          sub:
            [newest?.version, older > 0 ? insightsWords.olderVersions(older) : undefined]
              .filter(Boolean)
              .join(' · ') || undefined,
          value: share(client.percentage),
          share: client.percentage / 100,
        };
  });

/** The Clients block of a page: the first few clients, then the rest as one muted bar. */
export function toClientShares(now: Stats | undefined, grouping: string, shown = 4) {
  const bars = toClientBars(now, grouping);
  const rest = bars.slice(shown);
  const restShare = rest.reduce((sum, entry) => sum + entry.share, 0);
  return [
    ...bars.slice(0, shown).map(({ sub: _, ...entry }) => entry),
    ...(rest.length > 0
      ? [
          {
            label: insightsWords.others(rest.length),
            value: share(restShare * 100),
            share: restShare,
            muted: true,
          },
        ]
      : []),
  ];
}

const ticks = (from: number, to: number, count = 7) => {
  const span = to - from;
  const label =
    span >= 2 * day ? formatDay : (moment: number) => timeOf(new Date(moment).toISOString());
  return Array.from({ length: count }, (_, index) => ({
    at: (index + 0.5) / count,
    label: label(from + ((index + 0.5) / count) * span),
  }));
};

// The smallest round ceiling over `max` that splits into four even steps.
const ceiling = (max: number): { yMax: number; step: number } => {
  const rough = Math.max(max, 4) / 4;
  const power = 10 ** Math.floor(Math.log10(rough));
  const step = [1, 1.5, 2, 2.5, 3, 4, 5, 6, 8, 10].find(nice => nice * power >= rough)! * power;
  return { yMax: step * 4, step };
};

const spanWords = (ms: number) => {
  const [size, name] =
    ms >= day
      ? ([day, 'day'] as const)
      : ms >= hour
        ? ([hour, 'hour'] as const)
        : ([minute, 'minute'] as const);
  return insightsWords.chart.span(Math.max(1, Math.round(ms / size)), name);
};

const stepOf = (points: readonly { date: string }[], period: Period) =>
  points.length > 0 ? length(period) / points.length : hour;

/** What a chart block is given while it shows a state and no chart. */
export const emptyChart: TimeSeriesSeriesProps = {
  label: '',
  series: [],
  yMax: 4,
  yTicks: [],
  xTicks: [],
  formatPoint: String,
  formatValue: formatCompact,
};

type RequestsOptions = { unit: 'requests' | 'minute'; view: 'line' | 'bars' };

/** Requests over time: the period's requests and failed requests, as a line or as bars. */
export function toRequestsChart(
  source: Pick<Stats, 'requestsOverTime' | 'failuresOverTime'> &
    Partial<Pick<Stats, 'requestBars' | 'failureBars'>>,
  period: Period,
  { unit, view }: RequestsOptions,
): TimeSeriesSeriesProps {
  const bars = view === 'bars' && source.requestBars !== undefined;
  const asked = bars ? source.requestBars! : source.requestsOverTime;
  const failures = bars ? (source.failureBars ?? []) : source.failuresOverTime;
  const step = stepOf(asked, period);
  const scale = (value: number) =>
    unit === 'minute' ? Math.round(value / (step / minute)) : value;
  const requests = asked.map(point => scale(point.value));
  const failed = failures.map(point => scale(point.value));
  const { yMax, step: tick } = ceiling(Math.max(0, ...requests));
  const from = new Date(period.from).getTime();
  const peak = requests.indexOf(Math.max(...requests));
  const words = insightsWords.chart;
  const at = (index: number) => formatTime(from + index * step);

  return {
    label: words.requests(periodLabel(period)),
    kind: bars ? 'bars' : 'area',
    series: [
      { label: words.series.requests, color: 'accent', values: requests },
      { label: words.series.failed, color: 'danger', area: false, values: failed },
    ],
    yMax,
    yTicks: valueTicks(yMax, tick, formatCompact),
    xTicks: ticks(from, new Date(period.to).getTime()),
    formatPoint: at,
    formatValue: formatCompact,
    notes:
      peak >= 0 && requests[peak]! > 0
        ? [
            {
              at: peak,
              value: requests[peak],
              title: words.peak(at(peak)),
              detail: words.peakDetail(
                formatCompact(requests[peak]!),
                unit === 'minute' ? words.perMinute : words.inSpan(spanWords(step)),
              ),
              rule: !bars,
            },
          ]
        : undefined,
    legendNote: bars ? words.eachBar(spanWords(step)) : undefined,
  };
}

const bandWords = (from: number, to: number | null | undefined) =>
  insightsWords.chart.band(formatLatency(from), to == null ? undefined : formatLatency(to));

const axisLatency = (ms: number) =>
  ms < 1000 ? `${Math.round(ms)}ms` : `${Number((ms / 1000).toFixed(ms < 10_000 ? 1 : 0))}s`;

// The bands that hold requests, joined into at most `most` wider ones so each can be read.
const folded = (counts: readonly number[], most: number) => {
  const held = counts.flatMap((count, index) => (count > 0 ? [index] : []));
  const first = held[0] ?? 0;
  const span = (held.at(-1) ?? counts.length - 1) - first + 1;
  const size = Math.max(1, Math.ceil(span / most));
  return { first, size, length: Math.ceil(span / size) };
};

// The heatmap's rows: nectar's bands that hold requests, joined into about a dozen.
const heatRows = (heat: Stats['durationHeatmap']) => {
  const { bands, columns } = heat;
  const totals = bands.map((_, band) =>
    columns.reduce((sum, column) => sum + (column.counts[band] ?? 0), 0),
  );
  const { first, size, length } = folded(totals, 12);
  const top = bands.at(-1) ?? 0;
  return {
    length,
    /** Where each row starts in ms, and one more for where the last ends. */
    edges: Array.from({ length: length + 1 }, (_, row) => bands[first + row * size] ?? top * 2),
    counts: columns.map(column =>
      Array.from({ length }, (_, row) =>
        column.counts
          .slice(first + row * size, first + (row + 1) * size)
          .reduce((sum, count) => sum + count, 0),
      ),
    ),
  };
};

type LatencyOptions = {
  view: 'line' | 'histogram' | 'heatmap';
  /** Off is a target that sends no traces: the heatmap's cells open nothing. */
  traces: boolean;
};

/** Latency: percentile lines, a histogram or a heatmap of the same period. */
export function toLatencyChart(
  now: Stats,
  period: Period,
  { view, traces }: LatencyOptions,
): TimeSeriesProps {
  const words = insightsWords.chart;
  const from = new Date(period.from).getTime();
  const xTicks = ticks(from, new Date(period.to).getTime());
  const label = periodLabel(period);

  if (view === 'heatmap') {
    const { columns } = now.durationHeatmap;
    const rows = heatRows(now.durationHeatmap);
    const step = stepOf(columns, period);
    const peak = Math.max(1, ...rows.counts.flat());
    const every = Math.max(1, Math.round(rows.length / 4));
    return {
      kind: 'heatmap',
      label: words.heatmap(label),
      columns: columns.length,
      rows: rows.length,
      cells: rows.counts.flatMap((counts, column) =>
        counts.flatMap((count, row) => (count > 0 ? [{ column, row, share: count / peak }] : [])),
      ),
      yTicks: rows.edges.flatMap((edge, row) =>
        row % every === 0 ? [{ at: row / rows.length, label: axisLatency(edge) }] : [],
      ),
      xTicks,
      formatCell: cell =>
        words.cell(
          formatTime(from + cell.column * step),
          spanWords(step),
          bandWords(rows.edges[cell.row] ?? 0, rows.edges[cell.row + 1]),
          formatCompact(Math.round(cell.share * peak)),
        ),
      legendNote: traces ? words.heatmapNote : words.noTraces,
    } satisfies TimeSeriesHeatmapProps;
  }

  if (view === 'histogram') {
    const asked = now.durationHistogram;
    const fold = folded(
      asked.map(band => band.count),
      16,
    );
    const bands = Array.from({ length: fold.length }, (_, index) => {
      const joined = asked.slice(
        fold.first + index * fold.size,
        fold.first + (index + 1) * fold.size,
      );
      return {
        from: joined[0]?.from ?? 0,
        to: joined.at(-1)?.to,
        count: joined.reduce((sum, band) => sum + band.count, 0),
      };
    });
    const { yMax, step } = ceiling(Math.max(0, ...bands.map(band => band.count)));
    const total = bands.reduce((sum, band) => sum + band.count, 0);
    // Where a percentile falls among the bands, counted in bands from the left.
    const markerAt = (portion: number) => {
      let seen = 0;
      for (const [index, band] of bands.entries()) {
        if (band.count > 0 && seen + band.count >= total * portion) {
          return index + (total * portion - seen) / band.count;
        }
        seen += band.count;
      }
      return bands.length;
    };
    const every = Math.max(1, Math.round(bands.length / 7));
    return {
      label: words.histogram(label),
      kind: 'histogram',
      series: [
        { label: words.series.requests, color: 'accent', values: bands.map(band => band.count) },
      ],
      yMax,
      yTicks: valueTicks(yMax, step, formatCompact),
      xTicks: bands.flatMap((band, index) =>
        index % every === every - 1 && band.to != null
          ? [{ at: (index + 0.5) / bands.length, label: axisLatency(band.to) }]
          : [],
      ),
      formatPoint: index => bandWords(bands[index]?.from ?? 0, bands[index]?.to),
      formatValue: formatCompact,
      markers:
        total > 0
          ? [
              { at: markerAt(0.9), label: 'p90', color: 3 },
              { at: markerAt(0.95), label: 'p95', color: 4 },
              { at: markerAt(0.99), label: 'p99', color: 5 },
            ]
          : undefined,
      legend: false,
      legendNote: words.histogramNote,
    };
  }

  const points = now.durationOverTime;
  const step = stepOf(points, period);
  const { yMax, step: tick } = ceiling(Math.max(0, ...points.map(point => point.duration.p99)));
  const line = (key: 'p75' | 'p90' | 'p95' | 'p99') => points.map(point => point.duration[key]);
  return {
    label: words.percentiles(label),
    series: [
      { label: 'p75', color: 2, values: line('p75') },
      { label: 'p90', color: 3, values: line('p90') },
      { label: 'p95', color: 4, values: line('p95') },
      { label: 'p99', color: 5, values: line('p99') },
    ],
    yMax,
    yTicks: valueTicks(yMax, tick, axisLatency),
    xTicks,
    formatPoint: index => formatTime(from + index * step),
    formatValue: formatLatency,
  };
}

/** What a heatmap cell holds: where its time starts, and its latency range in ms. */
export function heatmapBucket(now: Stats, period: Period, cell: TimeSeriesCell) {
  const rows = heatRows(now.durationHeatmap);
  return {
    from:
      new Date(period.from).getTime() + cell.column * stepOf(now.durationHeatmap.columns, period),
    min: rows.edges[cell.row] ?? 0,
    max: rows.edges[cell.row + 1] ?? 0,
  };
}

type Bar = NonNullable<InsightsBarQuery['target']>;

/** The operations and clients the bar's panels offer, and names for the hashes it holds. */
export function toBarOptions(target: Bar | null | undefined) {
  const operations = (target?.operationsStats.operations.edges ?? []).map(({ node }) => ({
    value: node.operationHash,
    label: node.name,
  }));
  const clients = (target?.operationsStats.clients.edges ?? []).map(({ node }) => ({
    value: node.name,
    label: node.name,
  }));
  return {
    /** Whether the target answered at all. */
    there: target != null,
    /** Every request of the period, whatever the filters. */
    total: target?.operationsStats.totalRequests ?? 0,
    /** The most sent operation of a kind, or of any kind. */
    firstOf: (kind?: string) =>
      target?.operationsStats.operations.edges.find(
        edge => kind === undefined || edge.node.kind.toLowerCase() === kind,
      )?.node.operationHash,
    operations,
    clients,
    clientsNote: insightsWords.mostFrequent(clients.length),
    nameOf: (hash: string) => operations.find(option => option.value === hash)?.label ?? hash,
    /** An operation's part of everything the target served in the period, in percent. */
    shareOf: (hash: string) =>
      target?.operationsStats.operations.edges.find(edge => edge.node.operationHash === hash)?.node
        .percentage,
  };
}

/** How far back the date menu goes: the days the organization's plan keeps, and the note saying so. */
export function toRetention(data: InsightsBarQuery | undefined, now: Date) {
  const organization = data?.organizationBySlug;
  if (!organization) {
    return undefined;
  }
  const days = organization.usageRetentionInDays;
  return { days, now, note: insightsWords.retention(planNames[organization.plan], days) };
}

/** One client's four numbers, from the traffic narrowed to it. */
export function toClientStats(
  now: Stats | undefined,
  before: Totals | undefined,
  period: Period,
  drawn: readonly StatGroupEntry[],
): StatGroupEntry[] {
  if (!now) {
    return [];
  }
  const earlier = before && before.totalRequests > 0 ? before : undefined;
  const change = moved(now.totalRequests, earlier?.totalRequests);
  return [
    { ...drawn[0]!, value: formatCompact(now.totalRequests), ...none, ...change },
    { ...drawn[1]!, value: perMinute(now.totalRequests, period), ...none, ...change },
    {
      ...drawn[2]!,
      value: String(now.totalOperations),
      change: earlier ? insightsWords.before(earlier.totalOperations) : undefined,
      tone: undefined,
    },
    { ...drawn[3]!, value: String(versionsOf(now).length), change: undefined, tone: undefined },
  ];
}

const versionsOf = (now: Stats | undefined) =>
  [...(now?.clients.edges[0]?.node.versions ?? [])].sort((a, b) =>
    b.version.localeCompare(a.version, undefined, { numeric: true }),
  );

/** The operations one client sent, with each one's part of the client's requests and of all traffic. */
export const toClientOperations = (now: Stats | undefined, total: number): FieldOperation[] =>
  (now?.operations.edges ?? []).map(({ node }) => ({
    hash: node.operationHash,
    name: node.name,
    requests: formatCompact(node.count),
    ofTotal: share(now && now.totalRequests > 0 ? (node.count / now.totalRequests) * 100 : 0),
    seenIn: '',
    share: share(total > 0 ? (node.count / total) * 100 : 0),
  }));

/** One client's requests by the version that sent them, newest first. */
export function toVersionShares(now: Stats | undefined): BarEntry[] {
  const versions = versionsOf(now);
  const sent = versions.reduce((sum, version) => sum + version.count, 0);
  return versions.map((version, index) => ({
    label: version.version,
    sub:
      versions.length < 2
        ? undefined
        : index === 0
          ? insightsPageWords.newest
          : index === versions.length - 1
            ? insightsPageWords.oldest
            : undefined,
    value: share(sent > 0 ? (version.count / sent) * 100 : 0),
    share: sent > 0 ? version.count / sent : 0,
  }));
}

/** One client's page in a sentence. */
export const toClientSummary = (now: Stats, range: DateRangeText) =>
  insightsPageWords.clientSummary(
    formatCompact(now.totalRequests),
    rangeWords(range),
    now.totalOperations,
    versionsOf(now).length,
  );

/** One operation's page in a sentence. */
export const toOperationSummary = (now: Stats, range: DateRangeText, portion: number | undefined) =>
  insightsPageWords.operationSummary(
    formatCompact(now.totalRequests),
    rangeWords(range),
    now.clients.edges.length,
    share(portion ?? 0),
    formatLatency(now.duration.p99),
  );

/** One operation's Traffic tray: its share of the target's traffic in place of the operation count. */
export function toOperationTraffic(
  now: Stats,
  before: Totals | undefined,
  period: Period,
  portion: number | undefined,
  drawn: readonly StatGroupEntry[],
): StatGroupEntry[] {
  const traffic = toTrafficStats(now, before, period);
  return traffic.map((stat, index) =>
    index === 2
      ? { ...drawn[2]!, value: share(portion ?? 0), change: undefined, tone: undefined }
      : { ...stat, caption: drawn[index]?.caption ?? stat.caption },
  );
}
