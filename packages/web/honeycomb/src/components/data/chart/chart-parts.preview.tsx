import type { ReactNode } from 'react';
import { createPreview, type NavPath } from 'react-foundry';
import { ChartFrame } from './chart-frame';
import { ChartAxes, ChartBand, chartFooter, chartGutter, ChartNote } from './chart-parts';
import { useWidth } from './use-width';
import { foundationsStyles } from '../../../foundations/foundations.css';

export const nav: NavPath = 'Data/ChartParts';

const height = 200;

const yTicks = [0, 10, 20, 30, 40].map(value => ({
  at: value / 40,
  label: value === 0 ? '0' : `${value}K`,
}));

const xTicks = ['11 Nov', '12 Nov', '13 Nov', '14 Nov', '15 Nov', '16 Nov', '17 Nov'].map(
  (label, index) => ({ at: (index + 0.5) / 7, label }),
);

function Plot({ label, children }: { label: string; children: (plot: number) => ReactNode }) {
  const [frame, width] = useWidth<HTMLDivElement>();
  const plot = Math.max(0, width - chartGutter);
  return (
    <div className={foundationsStyles.reading}>
      <ChartFrame
        label={label}
        frameRef={frame}
        width={width}
        height={height + chartFooter}
        readout=""
        onKey={() => false}
        onLeave={() => {}}
      >
        <ChartAxes width={plot} height={height} yTicks={yTicks} xTicks={xTicks} />
        <g transform={`translate(${chartGutter} 0)`}>{children(plot)}</g>
      </ChartFrame>
    </div>
  );
}

export const Axes = createPreview(() => (
  <div className={foundationsStyles.page}>
    <Plot label="Axes">{() => null}</Plot>
  </div>
));

export const Band = createPreview(() => (
  <div className={foundationsStyles.page}>
    <Plot label="Axes with a band">
      {plot => (
        <ChartBand
          from={(3 / 7) * plot}
          to={(5 / 7) * plot}
          height={height}
          label="Weekend · 14–15 Nov"
        />
      )}
    </Plot>
  </div>
));

export const Note = createPreview(() => (
  <div className={foundationsStyles.page}>
    <Plot label="Axes with notes">
      {plot => (
        <>
          <ChartNote
            x={0.2 * plot}
            y={40}
            height={height}
            title="Peak · 13 Nov 14:00"
            detail="45.3K requests in one hour"
          />
          <ChartNote x={0.65 * plot} y={90} height={height} title="Deploy 4f2a91c" rule={false} />
        </>
      )}
    </Plot>
  </div>
));
