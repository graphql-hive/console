import { useMemo, useState, type ReactElement, type ReactNode } from 'react';
import { radius } from '@graphql-hive/design-tokens';
import { Row } from '@graphql-hive/honeycomb-primitives';
import { ChartFrame } from '../chart/chart-frame';
import {
  ChartAxes,
  ChartBand,
  chartFooter,
  chartGutter,
  ChartNote,
  type ChartTick,
} from '../chart/chart-parts';
import { linePoints, nearestIndex, nextIndex, runs } from '../chart/scale';
import { useSize } from '../chart/use-width';
import { Legend, type LegendEntry } from '../legend/legend';
import { Heatmap } from './heatmap';
import { chartStyles } from '../chart/chart.css';
import { seriesColorStyles, type SeriesColor } from '../chart/series-color.css';
import { timeSeriesStyles } from './time-series.css';

export type TimeSeriesEntry = {
  label: string;
  color: SeriesColor;
  /** One value per point, oldest first. `null` is a point with no data: the line breaks there. */
  values: readonly (number | null)[];
  /** Fills under the line. On by default when the chart's `kind` is `area`, off when it is `line`. */
  area?: boolean;
  /** Draws the line dashed, for a projection. */
  dashed?: boolean;
};

export type TimeSeriesBand = {
  /** The span, in points from the start. */
  from: number;
  to: number;
  /** `neutral` marks a span of time with dashed edges. `danger` fills it, for when an alert fired. */
  tone?: 'neutral' | 'danger';
  label?: string;
  /** Where the label goes: on the `plot`, or in the `legend` with a swatch. */
  labelIn?: 'plot' | 'legend';
};

export type TimeSeriesNote = {
  /** The point it calls out. */
  at: number;
  /** Its height on the y axis. Without it the note sits at the top of the plot. */
  value?: number;
  title: string;
  detail?: string;
  /** A hairline from the note down to the baseline. */
  rule?: boolean;
};

export type TimeSeriesMark = {
  /** A dot on one point, such as today on a projection. */
  at: number;
  value: number;
  color: SeriesColor;
};

export type TimeSeriesMarker = {
  /** Where it stands, in points from the start. A fraction puts it part way through a bar. */
  at: number;
  label: string;
  color: SeriesColor;
};

export type TimeSeriesCell = {
  /** Counted from 0 at the start. */
  column: number;
  /** Counted from 0 at the bottom. */
  row: number;
  /** How full the cell is, 0 to 1. */
  share: number;
};

export type TimeSeriesHeatmapProps = {
  /** Names the chart for assistive technology. */
  label: string;
  /** One cell per bucket of time and value, shaded by how much falls in it. */
  kind: 'heatmap';
  columns: number;
  rows: number;
  /** The cells with something in them. The rest are left empty. */
  cells: readonly TimeSeriesCell[];
  /** Labels up the left, for the rows. */
  yTicks?: readonly ChartTick[];
  /** Labels under the cells, for the columns. */
  xTicks?: readonly ChartTick[];
  /** A cell in words, such as "13 Nov, 200 to 400 ms: 12% of requests". */
  formatCell: (cell: TimeSeriesCell) => string;
  /**
   * Where a cell goes, such as the traces in its bucket. A cell with an address is a link, so it
   * can be opened in a new tab; Enter opens the cell the arrow keys are on.
   */
  cellHref?: (cell: TimeSeriesCell) => string | undefined;
  /** A cell was opened by a plain click or Enter. With it the link isn't followed: navigate here. */
  onCellOpen?: (cell: TimeSeriesCell) => void;
  /** `fill` makes the rows taller to take the height the chart's container has to spare. */
  height?: 'fill';
  /** One line under the chart, such as how to read the shading. */
  legendNote?: ReactNode;
  /** Called once the chart has drawn. */
  onReady?: () => void;
};

export type TimeSeriesSeriesProps = {
  /** Names the chart for assistive technology. */
  label: string;
  /**
   * `line` draws each series as a line and `area` fills under it. `bars` draws one bar per point
   * in time, and `histogram` one bar per bucket of a value. Unless `stacked`, the first series is
   * the bars and each later one is a solid strip along their base, such as the failed requests.
   */
  kind?: 'line' | 'area' | 'bars' | 'histogram';
  series: readonly TimeSeriesEntry[];
  /** Draws each series on top of the one before, so the top edge is the total. */
  stacked?: boolean;
  /** The top of the y axis. */
  yMax: number;
  yTicks: readonly ChartTick[];
  xTicks?: readonly ChartTick[];
  /** A point's place in words, such as "13 Nov, 14:00", for the tooltip and the readout. */
  formatPoint: (index: number) => string;
  /** A value in words, such as "45.3K". */
  formatValue: (value: number) => string;
  bands?: readonly TimeSeriesBand[];
  notes?: readonly TimeSeriesNote[];
  marks?: readonly TimeSeriesMark[];
  /** Dashed lines up the plot with a name on top, such as the percentiles on a histogram. */
  markers?: readonly TimeSeriesMarker[];
  /** A dashed line across the plot: `warning` for an alert's threshold, `neutral` for a limit. */
  threshold?: {
    value: number;
    tone?: 'warning' | 'neutral';
    label?: string;
    /** Where the label goes: on the `plot`, or in the `legend` with a swatch. */
    labelIn?: 'plot' | 'legend';
  };
  /**
   * The plot's height in px. `fill` takes the height the chart's container has to spare, and never
   * less than 200px: for a chart in a block that is as tall as the block beside it.
   */
  height?: number | 'fill';
  /** Under the chart: every series by name. Off for a chart whose heading says it all. */
  legend?: boolean;
  /** One line after the legend, or on its own under the chart when `legend` is off. */
  legendNote?: ReactNode;
  /** Called once the chart has drawn. */
  onReady?: () => void;
};

export type TimeSeriesProps = TimeSeriesSeriesProps | TimeSeriesHeatmapProps;

// The least plot height of a chart that fills its container.
const fillFrom = 200;

// The least height of a strip along the base of the bars, so a small count still shows.
const stripFrom = 2;

// A marker's line starts under its name.
const markerTop = 16;

/** A bar with its top corners rounded. `inset` moves the edge in, so a 1px stroke stays inside. */
function barPath(left: number, top: number, wide: number, bottom: number, inset: number): string {
  const x0 = left + inset;
  const x1 = left + wide - inset;
  const y0 = top + inset;
  const y1 = Math.max(y0, bottom - inset);
  const r = Math.max(0, Math.min(radius['2xs'] - inset, (x1 - x0) / 2, y1 - y0));
  return `M${x0},${y1} V${y0 + r} Q${x0},${y0} ${x0 + r},${y0} H${x1 - r} Q${x1},${y0} ${x1},${y0 + r} V${y1} Z`;
}

/** One or more series over time, with axes, a readout on hover and by arrow keys, and a legend. */
export function TimeSeries(props: TimeSeriesProps): ReactElement {
  return props.kind === 'heatmap' ? <Heatmap {...props} /> : <Series {...props} />;
}

function Series({
  label,
  kind = 'line',
  series,
  stacked = false,
  yMax,
  yTicks,
  xTicks,
  formatPoint,
  formatValue,
  bands,
  notes,
  marks,
  markers,
  threshold,
  height: heightProp = 200,
  legend = true,
  legendNote,
  onReady,
}: TimeSeriesSeriesProps): ReactElement {
  const [frame, width, frameHeight] = useSize<HTMLDivElement>();
  const fill = heightProp === 'fill';
  const footer = xTicks?.length ? chartFooter : 0;
  const height = fill ? Math.max(fillFrom, frameHeight - footer) : heightProp;
  const [hovered, setHovered] = useState<number>();
  const plot = Math.max(0, width - chartGutter);
  const count = series[0]?.values.length ?? 0;
  // Data that got shorter leaves no point under an index past its end.
  const active = hovered !== undefined && hovered < count ? hovered : undefined;
  const bars = kind === 'bars' || kind === 'histogram';
  const filled = kind === 'area';
  const thresholdTone = threshold?.tone ?? 'warning';
  const pitch = count > 0 ? plot / count : 0;
  const { x, y, edge } = useMemo(() => {
    const at = (index: number) =>
      bars ? (index + 0.5) * pitch : (index / Math.max(1, count - 1)) * plot;
    return {
      x: at,
      y: (value: number) => height - (value / yMax) * height,
      // Where a span starts and ends: a bar's edge, or a line's point.
      edge: (index: number) => (bars ? index * pitch : at(index)),
    };
  }, [bars, pitch, count, plot, height, yMax]);

  // What is drawn for each series: its own values, or with every series before it added on.
  const drawn = useMemo(() => {
    if (!stacked) {
      return series.map(entry => entry.values);
    }
    const totals = Array.from({ length: count }, () => 0);
    return series.map(entry =>
      entry.values.map((value, index) => (totals[index] = totals[index]! + (value ?? 0))),
    );
  }, [series, stacked, count]);

  const marksDrawn = useMemo(() => {
    if (plot === 0) {
      return null;
    }
    // Top layer first, so a stack's lower series are drawn over the ones above them.
    const order = stacked ? [...series.keys()].reverse() : [...series.keys()];
    return (
      <>
        <ChartAxes width={plot} height={height} yTicks={yTicks} xTicks={xTicks} />
        <g transform={`translate(${chartGutter} 0)`}>
          {bands?.map((band, index) =>
            band.tone === 'danger' ? (
              <g key={index}>
                <rect
                  x={edge(band.from)}
                  width={Math.max(1, edge(band.to) - edge(band.from))}
                  height={height}
                  className={timeSeriesStyles.alertBand}
                />
                {band.label && band.labelIn !== 'legend' ? (
                  <text
                    x={edge(band.from) + 8}
                    y={14}
                    dominantBaseline="central"
                    className={chartStyles.axisLabel}
                  >
                    {band.label}
                  </text>
                ) : null}
              </g>
            ) : (
              <ChartBand
                key={index}
                from={edge(band.from)}
                to={edge(band.to)}
                height={height}
                label={band.labelIn === 'legend' ? '' : (band.label ?? '')}
              />
            ),
          )}
          {bars
            ? order.map(at => {
                const entry = series[at]!;
                const gap = pitch > 12 ? 8 : pitch > 3 ? 1 : 0;
                const wide = pitch - gap;
                // Bars too thin for an outline are drawn as plain fills.
                const outlined = wide >= 8;
                const shapes = drawn[at]!.map((value, index) => {
                  const under = stacked && at > 0 ? (drawn[at - 1]![index] ?? 0) : 0;
                  if (value === null || value <= under) {
                    return null;
                  }
                  return {
                    index,
                    left: index * pitch + gap / 2,
                    top: Math.round(y(value)),
                    bottom: Math.round(y(under)),
                  };
                });
                if (!stacked && at > 0) {
                  return (
                    <g key={entry.label} className={seriesColorStyles.fill[entry.color]}>
                      {shapes.map(shape =>
                        shape ? (
                          <rect
                            key={shape.index}
                            x={shape.left}
                            y={Math.min(shape.top, height - stripFrom)}
                            width={Math.max(1, wide)}
                            height={Math.max(stripFrom, height - shape.top)}
                          />
                        ) : null,
                      )}
                    </g>
                  );
                }
                return (
                  <g key={entry.label}>
                    <g className={timeSeriesStyles.area[entry.color]}>
                      {shapes.map(shape =>
                        shape ? (
                          <path
                            key={shape.index}
                            d={barPath(shape.left, shape.top, Math.max(1, wide), shape.bottom, 0)}
                          />
                        ) : null,
                      )}
                    </g>
                    {outlined ? (
                      <g
                        className={`${timeSeriesStyles.barOutline} ${seriesColorStyles.stroke[entry.color]}`}
                      >
                        {shapes.map(shape =>
                          shape ? (
                            <path
                              key={shape.index}
                              d={barPath(shape.left, shape.top, wide, shape.bottom, 0.5)}
                            />
                          ) : null,
                        )}
                      </g>
                    ) : null}
                  </g>
                );
              })
            : order.map(at => {
                const entry = series[at]!;
                return (
                  <g key={entry.label}>
                    {runs(drawn[at]!).map(run => {
                      const path = linePoints(run.values, plot, height, yMax, run.first, count);
                      const from = x(run.first);
                      const to = x(run.first + run.values.length - 1);
                      // A stack's layer is filled down to the layer under it, not to the baseline.
                      const under =
                        stacked && at > 0
                          ? linePoints(drawn[at - 1] as number[], plot, height, yMax)
                              .split(' ')
                              .reverse()
                              .join(' ')
                          : `${to},${height} ${from},${height}`;
                      return (
                        <g key={run.first}>
                          {(entry.area ?? filled) ? (
                            <polygon
                              points={`${path} ${under}`}
                              className={
                                stacked
                                  ? timeSeriesStyles.stackedArea[entry.color]
                                  : timeSeriesStyles.area[entry.color]
                              }
                            />
                          ) : null}
                          <polyline
                            points={path}
                            className={`${chartStyles.line} ${seriesColorStyles.stroke[entry.color]} ${entry.dashed ? timeSeriesStyles.dashed : ''} ${entry.color === 'muted' ? timeSeriesStyles.reference : ''}`}
                          />
                        </g>
                      );
                    })}
                  </g>
                );
              })}
          {threshold ? (
            <>
              <line
                x1={0}
                x2={plot}
                y1={y(threshold.value)}
                y2={y(threshold.value)}
                className={timeSeriesStyles.threshold[thresholdTone]}
              />
              {threshold.label && threshold.labelIn !== 'legend' ? (
                <text
                  x={plot}
                  y={y(threshold.value) - 9}
                  textAnchor="end"
                  dominantBaseline="central"
                  className={chartStyles.axisLabel}
                >
                  {threshold.label}
                </text>
              ) : null}
            </>
          ) : null}
          {markers?.map((marker, index) => (
            <g key={index}>
              <line
                x1={edge(marker.at)}
                x2={edge(marker.at)}
                y1={markerTop}
                y2={height}
                className={`${timeSeriesStyles.marker} ${seriesColorStyles.stroke[marker.color]}`}
              />
              <text
                x={edge(marker.at)}
                y={markerTop / 2}
                textAnchor="middle"
                dominantBaseline="central"
                className={`${timeSeriesStyles.markerLabel} ${seriesColorStyles.fill[marker.color]}`}
              >
                {marker.label}
              </text>
            </g>
          ))}
          {marks?.map((mark, index) => (
            <circle
              key={index}
              cx={x(mark.at)}
              cy={y(mark.value)}
              r={3.5}
              className={seriesColorStyles.fill[mark.color]}
            />
          ))}
          {notes?.map((note, index) => (
            <ChartNote
              key={index}
              x={x(note.at)}
              y={note.value === undefined ? 0 : y(note.value)}
              height={height}
              title={note.title}
              detail={note.detail}
              rule={note.rule}
            />
          ))}
        </g>
      </>
    );
  }, [
    plot,
    height,
    series,
    drawn,
    stacked,
    bars,
    filled,
    count,
    pitch,
    x,
    y,
    edge,
    yMax,
    yTicks,
    xTicks,
    bands,
    notes,
    marks,
    markers,
    threshold,
    thresholdTone,
  ]);

  const legendItems: LegendEntry[] = [
    ...series.map(entry => ({
      label: entry.label,
      color: entry.color,
      look: entry.dashed ? ('dashed' as const) : undefined,
    })),
    ...(threshold?.label && threshold.labelIn === 'legend'
      ? [{ label: threshold.label, color: thresholdTone }]
      : []),
    ...(bands ?? [])
      .filter(band => band.label && band.labelIn === 'legend')
      .map(band => ({
        label: band.label,
        color: band.tone === 'danger' ? ('danger' as const) : ('other' as const),
        look: 'band' as const,
      })),
  ];

  const values =
    active === undefined
      ? []
      : series
          .map(entry => ({ entry, value: entry.values[active] ?? null }))
          .filter((row): row is { entry: TimeSeriesEntry; value: number } => row.value !== null);

  const readout =
    active === undefined
      ? ''
      : [
          formatPoint(active),
          values.map(row => `${row.entry.label} ${formatValue(row.value)}`).join(', '),
        ]
          .filter(part => part !== '')
          .join(': ');

  return (
    <div className={fill ? timeSeriesStyles.fill : timeSeriesStyles.root}>
      <ChartFrame
        label={label}
        frameRef={frame}
        width={width}
        height={height + footer}
        fillFrom={fill ? fillFrom + footer : undefined}
        readout={readout}
        onReady={onReady}
        onLeave={() => setHovered(undefined)}
        onKey={key => {
          const next = nextIndex(key, active, count, Math.max(1, Math.round(count / 7)));
          if (next !== undefined) {
            setHovered(next);
          }
          return next !== undefined;
        }}
        tooltip={
          active === undefined
            ? undefined
            : {
                x: chartGutter + x(active),
                y: 12,
                gap: 12,
                flip: x(active) > plot - 180,
                content: (
                  <>
                    <span>{formatPoint(active)}</span>
                    {values.map(row => (
                      <Row key={row.entry.label} gap={1.5} render={<span />}>
                        <span
                          className={`${timeSeriesStyles.tooltipSwatch} ${seriesColorStyles.background[row.entry.color]}`}
                        />
                        {row.entry.label} {formatValue(row.value)}
                      </Row>
                    ))}
                  </>
                ),
              }
        }
      >
        {marksDrawn}
        <g transform={`translate(${chartGutter} 0)`}>
          {active === undefined ? null : (
            <>
              <line
                x1={x(active)}
                x2={x(active)}
                y1={0}
                y2={height}
                className={chartStyles.crosshair}
              />
              {bars
                ? null
                : series.map((entry, at) => {
                    const value = entry.values[active] === null ? null : drawn[at]![active];
                    return value === null || value === undefined ? null : (
                      <circle
                        key={entry.label}
                        cx={x(active)}
                        cy={y(value)}
                        r={3.5}
                        className={`${chartStyles.point} ${seriesColorStyles.fill[entry.color]}`}
                      />
                    );
                  })}
            </>
          )}
          <rect
            width={plot}
            height={height}
            className={chartStyles.hit}
            onPointerMove={event => {
              const box = event.currentTarget.getBoundingClientRect();
              const share = (event.clientX - box.left) / box.width;
              setHovered(
                bars
                  ? Math.max(0, Math.min(count - 1, Math.floor(share * count)))
                  : nearestIndex(share, count),
              );
            }}
          />
        </g>
      </ChartFrame>
      {legend || legendNote !== undefined ? (
        <div className={timeSeriesStyles.legend}>
          <Legend items={legend ? legendItems : []} note={legendNote} />
        </div>
      ) : null}
    </div>
  );
}
