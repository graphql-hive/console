import { useRef, useState, type ReactElement, type ReactNode } from 'react';
import { createPreview, type NavPath } from 'react-foundry';
import {
  latencyHeat,
  latencyHeatHourly,
  requestsHourly,
  requestsPerMinute,
  requestsWeek,
} from '../fixtures/charts';
import { Heatmap } from './heatmap';
import { TimeSeries } from './time-series';
import { chartSpikePreviewStyles } from './chart-spike.preview.css';

export const nav: NavPath = 'Data/ChartSpike';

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
      (window as { chartSpikeDrawn?: number }).chartSpikeDrawn = ms;
      setTook(ms);
    }
  };
  return (
    <div className={chartSpikePreviewStyles.page}>
      {children(onReady)}
      <span className={chartSpikePreviewStyles.timing}>
        {took === undefined ? 'Drawing…' : `Drawn in ${took} ms`}
      </span>
    </div>
  );
}

const week = (data: ReturnType<typeof requestsWeek>, yMax: number, yStep: number) =>
  ({
    start: data.start,
    step: data.step,
    yMax,
    yStep,
    lines: [
      { label: 'Requests', tone: 'accent', area: true, values: data.requests },
      { label: 'Failed', tone: 'danger', values: data.failed },
    ],
  }) as const;

const hourly = {
  ...week(requestsHourly, 60_000, 15_000),
  label: 'Requests over time, 11 to 17 Nov',
  band: { from: 72, to: 120, label: 'Weekend · 14–15 Nov' },
  note: { at: 62, title: 'Peak · 13 Nov 14:00', detail: '45.3K requests in one hour' },
};

const perMinute = {
  ...week(requestsPerMinute, 1200, 300),
  label: 'Requests per minute, 11 to 17 Nov',
};

const sixWeeks = [3, 5, 8, 13, 21, 34].map(seed => requestsWeek(seed));

export const Requests = createPreview(() => (
  <Timed>
    {onReady => (
      <div className={chartSpikePreviewStyles.series}>
        <TimeSeries {...hourly} onReady={onReady} />
      </div>
    )}
  </Timed>
));

export const LatencyHeatmap = createPreview(() => (
  <Timed>
    {onReady => (
      <div className={chartSpikePreviewStyles.heat}>
        <Heatmap {...latencyHeat} label="Latency against time" onReady={onReady} />
      </div>
    )}
  </Timed>
));

export const PerMinute = createPreview(() => (
  <Timed>
    {onReady => (
      <div className={chartSpikePreviewStyles.series}>
        <TimeSeries {...perMinute} onReady={onReady} />
      </div>
    )}
  </Timed>
));

export const HeatmapHourly = createPreview(() => (
  <Timed>
    {onReady => (
      <div className={chartSpikePreviewStyles.series}>
        <Heatmap {...latencyHeatHourly} label="Latency against time" onReady={onReady} />
      </div>
    )}
  </Timed>
));

export const SixCharts = createPreview(() => (
  <Timed charts={6}>
    {onReady => (
      <div className={chartSpikePreviewStyles.six}>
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
