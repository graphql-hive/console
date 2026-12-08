import { useRef, useState, type ReactElement, type ReactNode } from 'react';
import { createPreview, defineControls, type NavPath } from 'react-foundry';
import {
  dayTicks,
  formatCompact,
  formatDay,
  formatMs,
  formatTime,
  latencyAlert,
  latencyBuckets,
  latencyBySubgraph,
  latencyHeat,
  latencyHeatHourly,
  latencySparse,
  requestsByProject,
  requestsDay,
  requestsHourly,
  requestsPerMinute,
  requestsWeek,
  usageMonth,
  valueTicks,
} from '../../../fixtures/charts';
import { TimeSeries, type TimeSeriesCell } from './time-series';
import { timeSeriesPreviewStyles } from './time-series.preview.css';

export const nav: NavPath = 'Data/TimeSeries';

/** Times from the first render to the last chart saying it has drawn. */
function Timed({
  charts = 1,
  children,
}: {
  charts?: number;
  children: (onReady: () => void) => ReactNode;
}): ReactElement {
  const started = useRef(performance.now());
  const [took, setTook] = useState<number>();
  const ready = useRef(0);
  const onReady = () => {
    ready.current += 1;
    if (ready.current === charts) {
      const ms = Math.round((performance.now() - started.current) * 10) / 10;
      (window as { timeSeriesDrawn?: number }).timeSeriesDrawn = ms;
      setTook(ms);
    }
  };
  return (
    <div className={timeSeriesPreviewStyles.page}>
      {children(onReady)}
      <span className={timeSeriesPreviewStyles.timing}>
        {took === undefined ? 'Drawing…' : `Drawn in ${took} ms`}
      </span>
    </div>
  );
}

const day = 24 * 60 * 60 * 1000;
const hourAt = (index: number) => formatTime(requestsHourly.start + index * requestsHourly.step);
const weekTicks = dayTicks(requestsHourly.start, 7);

const week = (data: ReturnType<typeof requestsWeek>, yMax: number, yStep: number) => ({
  series: [
    { label: 'Requests', color: 'accent', area: true, values: data.requests },
    { label: 'Failed', color: 'danger', values: data.failed },
  ] as const,
  yMax,
  yTicks: valueTicks(yMax, yStep, formatCompact),
  xTicks: weekTicks,
  formatPoint: (index: number) => formatTime(data.start + index * data.step),
  formatValue: formatCompact,
});

const widths = {
  full: timeSeriesPreviewStyles.series,
  half: timeSeriesPreviewStyles.half,
  squeezed: timeSeriesPreviewStyles.squeezed,
};

const sixHourly = Array.from({ length: 28 }, (_, at) =>
  Math.round(
    requestsHourly.requests.slice(at * 6, at * 6 + 6).reduce((sum, value) => sum + value, 0) / 6,
  ),
);

export const Playground = createPreview({
  controls: defineControls({
    kind: { type: 'select', options: ['line', 'area', 'bars', 'histogram'], default: 'area' },
    width: { type: 'select', options: ['full', 'half', 'squeezed'], default: 'full' },
    band: { type: 'boolean', default: true },
    note: { type: 'boolean', default: true },
    legend: { type: 'boolean', default: true },
    legendNote: { type: 'text', default: 'The weekend dip is normal for this target.' },
  }),
  render: ({ kind, width, band, note, legend, legendNote }) => {
    // A week of hourly bars is too thin to read as bars, so they are drawn per six hours.
    const every = kind === 'bars' || kind === 'histogram' ? 6 : 1;
    const peak = Math.floor(62 / every);
    const requests = every === 1 ? requestsHourly.requests : sixHourly;
    return (
      <div className={timeSeriesPreviewStyles.page}>
        <div className={widths[width]}>
          <TimeSeries
            {...week(requestsHourly, 60_000, 15_000)}
            label="Requests over time, 11 to 17 Nov"
            kind={kind}
            series={[
              { label: 'Requests', color: 'accent', values: requests },
              ...(every === 1
                ? [
                    {
                      label: 'Failed',
                      color: 'danger',
                      area: false,
                      values: requestsHourly.failed,
                    } as const,
                  ]
                : []),
            ]}
            formatPoint={index => hourAt(index * every)}
            height={225}
            bands={
              band
                ? [{ from: 72 / every, to: 120 / every, label: 'Weekend · 14–15 Nov' }]
                : undefined
            }
            notes={
              note
                ? [
                    {
                      at: peak,
                      value: requests[peak],
                      title: 'Peak · 13 Nov',
                      detail: `${formatCompact(requests[peak]!)} requests an hour`,
                    },
                  ]
                : undefined
            }
            legend={legend}
            legendNote={legendNote || undefined}
          />
        </div>
      </div>
    );
  },
});

export const Latency = createPreview(() => (
  <div className={timeSeriesPreviewStyles.page}>
    <div className={timeSeriesPreviewStyles.series}>
      <TimeSeries
        label="p95 latency by subgraph, 11 to 17 Nov"
        series={latencyBySubgraph.map((entry, index) => ({
          ...entry,
          color: ([2, 3, 4, 5] as const)[index]!,
        }))}
        yMax={500}
        yTicks={valueTicks(500, 100, formatMs)}
        xTicks={weekTicks}
        formatPoint={hourAt}
        formatValue={formatMs}
      />
    </div>
  </div>
));

export const RequestsByProject = createPreview(() => (
  <div className={timeSeriesPreviewStyles.page}>
    <div className={timeSeriesPreviewStyles.series}>
      <TimeSeries
        label="Requests by project, 11 to 17 Nov"
        stacked
        series={requestsByProject.map((entry, index) => ({
          ...entry,
          area: true,
          color: ([1, 2, 3, 4, 'other'] as const)[index]!,
        }))}
        yMax={60_000}
        yTicks={valueTicks(60_000, 15_000, formatCompact)}
        xTicks={weekTicks}
        formatPoint={hourAt}
        formatValue={formatCompact}
        bands={[{ from: 72, to: 120, label: 'Weekend · 14–15 Nov' }]}
      />
    </div>
  </div>
));

export const LatencyAlert = createPreview({
  controls: defineControls({
    sparse: { type: 'boolean', default: false },
  }),
  render: ({ sparse }) => (
    <div className={timeSeriesPreviewStyles.page}>
      <div className={timeSeriesPreviewStyles.series}>
        <TimeSeries
          label="p95 latency against its alert, 11 to 17 Nov"
          series={[
            ...(sparse
              ? []
              : [{ label: 'p99', color: 'muted', values: latencyAlert.p99 } as const]),
            {
              label: 'p95',
              color: 'accent',
              area: true,
              values: sparse ? latencySparse : latencyAlert.p95,
            },
          ]}
          yMax={800}
          yTicks={valueTicks(800, 200, formatMs)}
          xTicks={weekTicks}
          formatPoint={hourAt}
          formatValue={formatMs}
          threshold={{ value: latencyAlert.threshold }}
          bands={latencyAlert.fired
            .filter(span => !sparse || span.from >= 52)
            .map(span => ({ ...span, tone: 'danger' }))}
          notes={[
            {
              at: 62,
              value: latencyAlert.p95[62],
              title: 'Peak · 13 Nov 14:00',
              detail: formatMs(latencyAlert.p95[62]!),
              rule: false,
            },
          ]}
          legendNote="The dashed line is the alert at 400 ms. Shaded hours are when it fired."
        />
      </div>
    </div>
  ),
});

export const Usage = createPreview(() => (
  <div className={timeSeriesPreviewStyles.page}>
    <div className={timeSeriesPreviewStyles.series}>
      <TimeSeries
        label="Operations used this month against the plan's limit"
        series={[
          { label: 'Used', color: 'accent', area: true, values: usageMonth.used },
          { label: 'Projected', color: 'accent', dashed: true, values: usageMonth.projected },
        ]}
        yMax={125_000_000}
        yTicks={valueTicks(125_000_000, 25_000_000, formatCompact)}
        xTicks={dayTicks(usageMonth.start, usageMonth.days, 5)}
        formatPoint={index => formatDay(usageMonth.start + index * day)}
        formatValue={formatCompact}
        threshold={{ value: usageMonth.limit, tone: 'neutral', label: 'Limit · 100M' }}
        bands={[
          { from: usageMonth.reaches, to: usageMonth.days - 1, tone: 'danger', label: 'Paused' },
        ]}
        marks={[
          { at: usageMonth.today, value: usageMonth.usedToday, color: 'accent' },
          { at: usageMonth.reaches, value: usageMonth.limit, color: 'danger' },
        ]}
        legendNote="Reporting pauses once the limit is reached."
      />
    </div>
  </div>
));

export const Bars = createPreview(() => (
  <div className={timeSeriesPreviewStyles.page}>
    <div className={timeSeriesPreviewStyles.series}>
      <TimeSeries
        label="Requests per hour, 13 Nov"
        kind="bars"
        series={[{ label: 'Requests', color: 'accent', values: requestsDay.requests }]}
        yMax={60_000}
        yTicks={valueTicks(60_000, 15_000, formatCompact)}
        xTicks={[0, 6, 12, 18].map(at => ({ at: (at + 0.5) / 24, label: `${at}:00` }))}
        formatPoint={index => formatTime(requestsDay.start + index * requestsDay.step)}
        formatValue={formatCompact}
        bands={[{ from: 9, to: 17, label: 'Working hours' }]}
        legend={false}
      />
    </div>
  </div>
));

const bucket = (index: number) =>
  `${index * latencyBuckets.step} to ${(index + 1) * latencyBuckets.step} ms`;

export const Histogram = createPreview(() => (
  <div className={timeSeriesPreviewStyles.page}>
    <div className={timeSeriesPreviewStyles.series}>
      <TimeSeries
        label="Requests by how long they took"
        kind="histogram"
        series={[{ label: 'Requests', color: 'accent', values: latencyBuckets.counts }]}
        yMax={50_000}
        yTicks={valueTicks(50_000, 10_000, formatCompact)}
        xTicks={[0, 4, 8, 12, 16, 20, 24, 28].map(at => ({
          at: at / 28,
          label: formatMs(at * latencyBuckets.step),
        }))}
        formatPoint={bucket}
        formatValue={formatCompact}
        legend={false}
      />
    </div>
  </div>
));

const cellInWords = (cell: TimeSeriesCell) =>
  `Column ${cell.column + 1}, row ${cell.row + 1}: ${Math.round(cell.share * 100)}%`;

export const Heatmap = createPreview(() => (
  <div className={timeSeriesPreviewStyles.page}>
    <div className={timeSeriesPreviewStyles.half}>
      <TimeSeries
        {...latencyHeat}
        kind="heatmap"
        label="Latency against time"
        yTicks={[0, 3, 6, 9, 12].map(row => ({ at: row / 12, label: formatMs(row * 50) }))}
        xTicks={dayTicks(requestsHourly.start, 7)}
        formatCell={cellInWords}
      />
    </div>
  </div>
));

export const Squeezed = createPreview(() => (
  <div className={timeSeriesPreviewStyles.page}>
    <div className={timeSeriesPreviewStyles.squeezed}>
      <TimeSeries
        {...week(requestsHourly, 60_000, 30_000)}
        label="Requests over time, 11 to 17 Nov"
        xTicks={dayTicks(requestsHourly.start, 7, 3)}
        height={120}
      />
    </div>
    <div className={timeSeriesPreviewStyles.squeezed}>
      <TimeSeries
        label="Requests by project, 11 to 17 Nov"
        stacked
        series={requestsByProject.map((entry, index) => ({
          ...entry,
          label: `${entry.label}-with-a-long-project-name`,
          area: true,
          color: ([1, 2, 3, 4, 'other'] as const)[index]!,
        }))}
        yMax={60_000}
        yTicks={valueTicks(60_000, 30_000, formatCompact)}
        formatPoint={hourAt}
        formatValue={formatCompact}
        height={120}
      />
    </div>
  </div>
));

export const PerMinute = createPreview(() => (
  <Timed>
    {onReady => (
      <div className={timeSeriesPreviewStyles.series}>
        <TimeSeries
          {...week(requestsPerMinute, 1200, 300)}
          label="Requests per minute, 11 to 17 Nov"
          height={225}
          onReady={onReady}
        />
      </div>
    )}
  </Timed>
));

export const HeatmapHourly = createPreview(() => (
  <Timed>
    {onReady => (
      <div className={timeSeriesPreviewStyles.series}>
        <TimeSeries
          {...latencyHeatHourly}
          kind="heatmap"
          label="Latency against time"
          formatCell={cellInWords}
          onReady={onReady}
        />
      </div>
    )}
  </Timed>
));

const sixWeeks = [3, 5, 8, 13, 21, 34].map(seed => requestsWeek(seed));

export const SixCharts = createPreview(() => (
  <Timed charts={6}>
    {onReady => (
      <div className={timeSeriesPreviewStyles.six}>
        {sixWeeks.map((data, index) => (
          <TimeSeries
            key={index}
            {...week(data, 90_000, 30_000)}
            label={`Requests, graph ${index + 1}`}
            onReady={onReady}
          />
        ))}
      </div>
    )}
  </Timed>
));
