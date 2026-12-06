import type { ReactElement } from 'react';
import { chartStyles } from './chart.css';

/** Figma's Chart axes: a 48px gutter for the y labels, which end 8px before the plot. */
export const chartGutter = 48;
/** The room under the plot for the x labels, and where their middle sits in it. */
export const chartFooter = 27;
const xLabelAt = 19;

export type ChartTick = {
  /** Where the tick is, as a share of the axis: 0 is the left or the baseline. */
  at: number;
  label: string;
};

export type ChartAxesProps = {
  /** The plot's size in px, without the gutter or the x labels. */
  width: number;
  height: number;
  yTicks: readonly ChartTick[];
  xTicks?: readonly ChartTick[];
  /** Off for a chart that is its own grid, such as a heatmap: only the labels are drawn. */
  lines?: boolean;
};

/** Gridlines with their y labels in the gutter, and x labels under the plot. Drawn from the chart's left edge. */
export function ChartAxes({
  width,
  height,
  yTicks,
  xTicks = [],
  lines = true,
}: ChartAxesProps): ReactElement {
  return (
    <>
      {yTicks.map(tick => {
        const y = height - tick.at * height;
        return (
          <g key={tick.at}>
            {lines ? (
              <rect
                x={chartGutter}
                y={Math.round(y)}
                width={width}
                height={1}
                className={tick.at === 0 ? chartStyles.baseline : chartStyles.grid}
              />
            ) : null}
            <text
              x={chartGutter - 8}
              y={y}
              textAnchor="end"
              dominantBaseline="central"
              className={chartStyles.axisLabel}
            >
              {tick.label}
            </text>
          </g>
        );
      })}
      {xTicks.map(tick => (
        <text
          key={tick.at}
          x={chartGutter + tick.at * width}
          y={height + xLabelAt}
          textAnchor="middle"
          dominantBaseline="central"
          className={chartStyles.axisLabel}
        >
          {tick.label}
        </text>
      ))}
    </>
  );
}

export type ChartBandProps = {
  /** The span's edges in px from the plot's left. */
  from: number;
  to: number;
  /** The plot's height. */
  height: number;
  label: string;
};

/** Marks a span of time, such as a weekend: dashed edges and a label, with no fill. Drawn inside the plot. */
export function ChartBand({ from, to, height, label }: ChartBandProps): ReactElement {
  return (
    <>
      <line x1={from} x2={from} y1={0} y2={height} className={chartStyles.bandEdge} />
      <line x1={to} x2={to} y1={0} y2={height} className={chartStyles.bandEdge} />
      <text
        x={to - 8}
        y={42}
        textAnchor="end"
        dominantBaseline="central"
        className={chartStyles.axisLabel}
      >
        {label}
      </text>
    </>
  );
}

export type ChartNoteProps = {
  /** The point, in px inside the plot. */
  x: number;
  y?: number;
  /** The plot's height, for the rule down to the baseline. */
  height: number;
  title: string;
  detail?: string;
  /** Draws a hairline from the point to the baseline. */
  rule?: boolean;
};

/** Calls out one point: a dot, a title and a line of detail. Drawn inside the plot. */
export function ChartNote({
  x,
  y = 0,
  height,
  title,
  detail,
  rule = true,
}: ChartNoteProps): ReactElement {
  return (
    <>
      {rule ? (
        <rect x={x} y={y} width={1} height={height - y} className={chartStyles.noteRule} />
      ) : null}
      <circle cx={x + 0.5} cy={y + 0.5} r={3.5} className={chartStyles.noteDot} />
      <text x={x + 10} y={y + 0.5} dominantBaseline="central" className={chartStyles.noteTitle}>
        {title}
      </text>
      {detail === undefined ? null : (
        <text x={x + 10} y={y + 17.5} dominantBaseline="central" className={chartStyles.noteDetail}>
          {detail}
        </text>
      )}
    </>
  );
}
