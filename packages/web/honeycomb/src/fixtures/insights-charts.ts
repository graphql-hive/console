import type { MetricChartProps } from '../components/blocks/metric-chart/metric-chart';
import type {
  TimeSeriesCell,
  TimeSeriesHeatmapProps,
  TimeSeriesProps,
  TimeSeriesSeriesProps,
} from '../components/data/time-series/time-series';
import {
  dayTicks,
  formatCompact,
  formatTime,
  latencyAlert,
  latencyHeat,
  latencySparse,
  requestsByProject,
  requestsHourly,
  valueTicks,
} from './charts';
import {
  failedSixHourly,
  formatLatency,
  formatSeconds,
  heatCellPeak,
  heatRowFrom,
  latencyHistogram,
  latencyPercentiles,
  requestsPeak,
  requestsSixHourly,
} from './insights';

const weekTicks = dayTicks(requestsHourly.start, 7);

// The smallest round ceiling over `max` that splits into four even steps.
const ceiling = (max: number): { yMax: number; step: number } => {
  const rough = max / 4;
  const power = 10 ** Math.floor(Math.log10(rough));
  const step = [1, 1.5, 2, 2.5, 3, 4, 5, 6, 8, 10].find(nice => nice * power >= rough)! * power;
  return { yMax: step * 4, step };
};

export type RequestsChartOptions = {
  unit?: 'requests' | 'minute';
  view?: 'line' | 'bars';
  /** `m` is the half-width block: the weekend loses its label so it can't run into the peak. */
  size?: 'full' | 'm';
};

/** Figma's Content / Requests: the week's requests and failed requests, as a line or as bars. */
export const requestsChart = ({
  unit = 'requests',
  view = 'line',
  size = 'full',
}: RequestsChartOptions = {}): TimeSeriesSeriesProps => {
  const bars = view === 'bars';
  const every = bars ? 6 : 1;
  const minutes = unit === 'minute' ? every * 60 : 1;
  const scale = (values: readonly number[]) => values.map(value => Math.round(value / minutes));
  const requests = scale(bars ? requestsSixHourly : requestsHourly.requests);
  const failed = scale(bars ? failedSixHourly : requestsHourly.failed);
  const { yMax, step } = ceiling(Math.max(...requests));
  const peak = Math.floor(requestsPeak / every);
  const count = formatCompact(requests[peak]!);
  const span = unit === 'minute' ? 'a minute' : bars ? 'in six hours' : 'in one hour';
  const weekend = 'The weekend dip is normal for this graph.';

  return {
    label: 'Requests over time, 11 to 17 Nov',
    kind: bars ? 'bars' : 'area',
    series: [
      { label: 'Requests', color: 'accent', values: requests },
      { label: 'Failed', color: 'danger', area: false, values: failed },
    ],
    yMax,
    yTicks: valueTicks(yMax, step, formatCompact),
    xTicks: weekTicks,
    formatPoint: index => formatTime(requestsHourly.start + index * every * requestsHourly.step),
    formatValue: formatCompact,
    bands: [
      {
        from: 72 / every,
        to: 120 / every,
        label: size === 'm' ? undefined : 'Weekend · 14–15 Nov',
      },
    ],
    notes: [
      {
        at: peak,
        value: requests[peak],
        title: bars ? 'Peak · 13 Nov, 12:00 to 18:00' : 'Peak · 13 Nov 14:00',
        detail: `${count} requests ${span}`,
        rule: !bars,
      },
    ],
    legendNote: bars ? `Each bar is six hours. ${weekend}` : weekend,
  };
};

const pointAt = (index: number) =>
  formatTime(latencyPercentiles.start + index * latencyPercentiles.step);

const rangeStart = (index: number) => (index === 0 ? 0 : latencyHistogram.ends[index - 1]!);

const range = (index: number) =>
  `${formatLatency(rangeStart(index))} to ${formatLatency(latencyHistogram.ends[index]!)}`;

const axisLatency = (ms: number) => (ms < 1000 ? `${ms}ms` : formatSeconds(ms));

const rowStart = (row: number) => heatRowFrom * 2 ** row;

/** What a heatmap cell holds: its six hours, from `from`, and its latency range in ms. */
export const heatCellBucket = (cell: TimeSeriesCell) => ({
  from: requestsHourly.start + cell.column * 6 * requestsHourly.step,
  min: rowStart(cell.row),
  max: rowStart(cell.row + 1),
});

const cellInWords = (cell: TimeSeriesCell) => {
  const from = requestsHourly.start + cell.column * 6 * requestsHourly.step;
  const latency = `${formatLatency(rowStart(cell.row))} to ${formatLatency(rowStart(cell.row + 1))}`;
  const count = formatCompact(Math.round(cell.share * heatCellPeak));
  return `${formatTime(from)}, 6 hours · ${latency} · ${count} requests`;
};

const heatmap = (traces: boolean): TimeSeriesHeatmapProps => ({
  ...latencyHeat,
  kind: 'heatmap',
  label: 'Latency against time, 11 to 17 Nov',
  yTicks: ['8ms', '64ms', '512ms', '4s', '32s'].map((label, at) => ({ at: at / 4, label })),
  xTicks: weekTicks,
  formatCell: cellInWords,
  cellHref: traces
    ? cell =>
        `#/acme/storefront-api/production/traces?from=${requestsHourly.start + cell.column * 6 * requestsHourly.step}&latency=${rowStart(cell.row)}-${rowStart(cell.row + 1)}`
    : undefined,
  legendNote: traces
    ? 'Stronger cells hold more requests. Each row doubles the latency of the one below.'
    : 'This target doesn’t send traces, so a cell can’t be opened.',
});

export type LatencyChartOptions = {
  view?: 'line' | 'histogram' | 'heatmap';
  /** Off is Figma's no-traces state of the heatmap. */
  traces?: boolean;
};

/** Figma's Content / Latency: percentile lines, a histogram or a heatmap of the same week. */
export const latencyChart = ({
  view = 'line',
  traces = true,
}: LatencyChartOptions = {}): TimeSeriesProps => {
  if (view === 'heatmap') {
    return heatmap(traces);
  }
  if (view === 'histogram') {
    return {
      label: 'Requests by how long they took, 11 to 17 Nov',
      kind: 'histogram',
      series: [{ label: 'Requests', color: 'accent', values: latencyHistogram.counts }],
      yMax: 800_000,
      yTicks: valueTicks(800_000, 200_000, formatCompact),
      xTicks: [1, 3, 5, 7, 9, 11, 13].map(index => ({
        at: (index + 0.5) / latencyHistogram.ends.length,
        label: axisLatency(latencyHistogram.ends[index]!),
      })),
      formatPoint: range,
      formatValue: formatCompact,
      markers: latencyHistogram.markers,
      legend: false,
      legendNote:
        'Requests per latency range. Ranges widen to the right so the tail stays readable.',
    };
  }
  return {
    label: 'Latency by percentile, 11 to 17 Nov',
    series: latencyPercentiles.series,
    yMax: 20_000,
    yTicks: valueTicks(20_000, 5000, formatSeconds),
    xTicks: weekTicks,
    formatPoint: pointAt,
    formatValue: formatLatency,
    notes: [
      {
        at: latencyPercentiles.spike,
        value: 17_200,
        title: '17.2s · 13 Nov 21:00',
        detail: '7ff8_CLI_SchemaCheckMutation',
      },
    ],
  };
};

export type SavedFilterChartState = 'populated' | 'sparse' | 'alert-firing' | 'by-project';

// The saved filter's latency runs in seconds: the shared alert series, stretched to a 5s alert.
const stretch = 5000 / latencyAlert.threshold;
const seconds = (values: readonly (number | null)[]) =>
  values.map(value => (value === null ? null : Math.round(value * stretch)));

const total = (values: readonly number[]) => values.reduce((sum, value) => sum + value, 0);

const headlines: Record<SavedFilterChartState, MetricChartProps['headline']> = {
  populated: { value: '2.3s', change: '↑ 6%', tone: 'danger', caption: 'vs previous 7 days' },
  sparse: { value: '2.2s', change: '↓ 3%', tone: 'success', caption: 'vs previous 7 days' },
  'alert-firing': {
    value: '2.6s',
    change: '↑ 18%',
    tone: 'danger',
    caption: 'vs previous 7 days',
  },
  'by-project': undefined,
};

/**
 * Figma's Content / Chart: the p95 latency of the saved filter "Checkout" against its alert, or
 * the organization's requests with one line per project.
 */
export const savedFilterChart = (
  state: SavedFilterChartState = 'populated',
): Pick<MetricChartProps, 'headline' | 'status'> & { chart: TimeSeriesSeriesProps } => {
  if (state === 'by-project') {
    return {
      chart: {
        label: 'Requests by project, 11 to 17 Nov',
        series: requestsByProject.slice(0, 4).map((entry, index) => ({
          label: `${entry.label} · ${formatCompact(total(entry.values))}`,
          color: ([1, 2, 3, 4] as const)[index]!,
          values: entry.values,
        })),
        yMax: 60_000,
        yTicks: valueTicks(60_000, 15_000, formatCompact),
        xTicks: weekTicks,
        formatPoint: index => formatTime(requestsHourly.start + index * requestsHourly.step),
        formatValue: formatCompact,
        height: 254,
      },
    };
  }

  const sparse = state === 'sparse';
  const firing = state === 'alert-firing';
  const fired = latencyAlert.fired.map(span => ({ ...span, tone: 'danger' as const }));
  return {
    headline: headlines[state],
    status: firing ? { tone: 'danger', label: 'Alert firing' } : undefined,
    chart: {
      label: 'p95 latency of the saved filter Checkout, 11 to 17 Nov',
      series: [
        {
          label: 'p95',
          color: 'accent',
          area: true,
          values: seconds(sparse ? latencySparse : latencyAlert.p95),
        },
        {
          label: 'p99',
          color: 'muted',
          values: seconds(
            sparse
              ? latencyAlert.p99.map((value, index) =>
                  latencySparse[index] === null ? null : value,
                )
              : latencyAlert.p99,
          ),
        },
      ],
      yMax: 10_000,
      yTicks: valueTicks(10_000, 2500, formatSeconds),
      xTicks: weekTicks,
      formatPoint: index => formatTime(requestsHourly.start + index * requestsHourly.step),
      formatValue: formatLatency,
      threshold: sparse
        ? undefined
        : { value: 5000, label: 'Alert threshold · 5s', labelIn: 'legend' },
      // While the alert fires, the last hours of the week are over the line as well.
      bands: sparse
        ? undefined
        : firing
          ? [...fired, { from: 160, to: 167, tone: 'danger' }]
          : fired,
      legendNote: sparse ? 'Gaps are hours with no matching requests.' : undefined,
    },
  };
};
