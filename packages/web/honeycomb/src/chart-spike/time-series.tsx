import { useEffect, useMemo, useState, type ReactElement } from 'react';
import {
  chartHeight,
  dayLabels,
  formatTime,
  formatValue,
  gutter,
  nextIndex,
  plotHeight,
  yTicks,
  type TimeSeriesSpikeProps,
} from './types';
import { useWidth } from './use-width';
import { chartSpikeStyles } from './chart-spike.css';

// Past two points per pixel a line only needs each pixel column's lowest and highest value.
function points(values: readonly number[], width: number, yMax: number): string {
  const x = (index: number) => (index / (values.length - 1)) * width;
  const y = (value: number) => plotHeight - (value / yMax) * plotHeight;
  const round = (value: number) => Math.round(value * 10) / 10;
  if (values.length <= width * 2) {
    return values.map((value, index) => `${round(x(index))},${round(y(value))}`).join(' ');
  }
  const out: string[] = [];
  const perColumn = values.length / width;
  for (let column = 0; column < width; column++) {
    const from = Math.floor(column * perColumn);
    const to = Math.min(values.length, Math.floor((column + 1) * perColumn));
    let low = from;
    let high = from;
    for (let index = from; index < to; index++) {
      if (values[index]! < values[low]!) low = index;
      if (values[index]! > values[high]!) high = index;
    }
    for (const index of low < high ? [low, high] : [high, low]) {
      out.push(`${round(x(index))},${round(y(values[index]!))}`);
    }
  }
  return out.join(' ');
}

/** A time series: lines and areas over a week, with a band, a note and a readout on hover. */
export function TimeSeries({
  label,
  start,
  step,
  lines,
  yMax,
  yStep,
  band,
  note,
  onReady,
}: TimeSeriesSpikeProps): ReactElement {
  const [element, width] = useWidth<HTMLDivElement>();
  const [active, setActive] = useState<number>();
  const plot = Math.max(0, width - gutter);
  const count = lines[0]?.values.length ?? 0;
  const x = (index: number) => (index / (count - 1)) * plot;

  useEffect(() => {
    if (width > 0) {
      const frame = requestAnimationFrame(() => onReady?.());
      return () => cancelAnimationFrame(frame);
    }
  }, [width > 0]);

  const marks = useMemo(
    () =>
      plot > 0 ? (
        <>
          {yTicks(yMax, yStep).map(tick => {
            const y = plotHeight - (tick / yMax) * plotHeight;
            return (
              <g key={tick}>
                <rect
                  x={gutter}
                  y={Math.round(y)}
                  width={plot}
                  height={1}
                  className={tick === 0 ? chartSpikeStyles.baseline : chartSpikeStyles.grid}
                />
                <text
                  x={40}
                  y={y}
                  textAnchor="end"
                  dominantBaseline="central"
                  className={chartSpikeStyles.axisLabel}
                >
                  {formatValue(tick)}
                </text>
              </g>
            );
          })}
          {dayLabels(start, step, count).map(tick => (
            <text
              key={tick.label}
              x={gutter + tick.at * plot}
              y={244}
              textAnchor="middle"
              dominantBaseline="central"
              className={chartSpikeStyles.axisLabel}
            >
              {tick.label}
            </text>
          ))}
          <g transform={`translate(${gutter} 0)`}>
            {band ? (
              <>
                <line
                  x1={x(band.from)}
                  x2={x(band.from)}
                  y1={0}
                  y2={plotHeight}
                  className={chartSpikeStyles.bandEdge}
                />
                <line
                  x1={x(band.to)}
                  x2={x(band.to)}
                  y1={0}
                  y2={plotHeight}
                  className={chartSpikeStyles.bandEdge}
                />
                <text
                  x={x(band.to) - 8}
                  y={42}
                  textAnchor="end"
                  dominantBaseline="central"
                  className={chartSpikeStyles.axisLabel}
                >
                  {band.label}
                </text>
              </>
            ) : null}
            {lines.map(line => {
              const path = points(line.values, plot, yMax);
              return (
                <g key={line.label}>
                  {line.area ? (
                    <polygon
                      points={`0,${plotHeight} ${path} ${plot},${plotHeight}`}
                      className={chartSpikeStyles.area}
                    />
                  ) : null}
                  <polyline points={path} className={chartSpikeStyles.line[line.tone]} />
                </g>
              );
            })}
            {note ? (
              <>
                <rect
                  x={x(note.at)}
                  y={0}
                  width={1}
                  height={plotHeight}
                  className={chartSpikeStyles.noteRule}
                />
                <circle
                  cx={x(note.at) + 0.5}
                  cy={0.5}
                  r={3.5}
                  className={chartSpikeStyles.noteDot}
                />
                <text
                  x={x(note.at) + 10}
                  y={0.5}
                  dominantBaseline="central"
                  className={chartSpikeStyles.noteTitle}
                >
                  {note.title}
                </text>
                <text
                  x={x(note.at) + 10}
                  y={17.5}
                  dominantBaseline="central"
                  className={chartSpikeStyles.noteDetail}
                >
                  {note.detail}
                </text>
              </>
            ) : null}
          </g>
        </>
      ) : null,
    [plot, start, step, lines, yMax, yStep, band, note, count],
  );

  const readout =
    active === undefined
      ? ''
      : `${formatTime(start + active * step)}: ${lines
          .map(line => `${line.label} ${formatValue(line.values[active]!)}`)
          .join(', ')}`;

  return (
    // oxlint-disable-next-line jsx-a11y/no-noninteractive-element-interactions -- arrow keys move the active point
    <div
      ref={element}
      role="group"
      aria-label={label}
      // oxlint-disable-next-line jsx-a11y/no-noninteractive-tabindex -- the chart takes focus so its points can be read by keyboard
      tabIndex={0}
      className={chartSpikeStyles.chart}
      onKeyDown={event => {
        if (event.key === 'Escape') {
          setActive(undefined);
          return;
        }
        const next = nextIndex(event.key, active, count, Math.max(1, Math.round(count / 7)));
        if (next !== undefined) {
          event.preventDefault();
          setActive(next);
        }
      }}
      onBlur={() => setActive(undefined)}
    >
      <svg width={width} height={chartHeight} className={chartSpikeStyles.svg} aria-hidden>
        {marks}
        {plot > 0 ? (
          <g transform={`translate(${gutter} 0)`}>
            {active === undefined ? null : (
              <>
                <line
                  x1={x(active)}
                  x2={x(active)}
                  y1={0}
                  y2={plotHeight}
                  className={chartSpikeStyles.crosshair}
                />
                {lines.map(line => (
                  <circle
                    key={line.label}
                    cx={x(active)}
                    cy={plotHeight - (line.values[active]! / yMax) * plotHeight}
                    r={3.5}
                    className={chartSpikeStyles.dot[line.tone]}
                  />
                ))}
              </>
            )}
            <rect
              width={plot}
              height={plotHeight}
              className={chartSpikeStyles.hit}
              onPointerMove={event => {
                const box = event.currentTarget.getBoundingClientRect();
                const index = Math.round(((event.clientX - box.left) / box.width) * (count - 1));
                setActive(Math.max(0, Math.min(count - 1, index)));
              }}
              onPointerLeave={() => setActive(undefined)}
            />
          </g>
        ) : null}
      </svg>
      {active === undefined ? null : (
        <div
          className={chartSpikeStyles.tooltip}
          style={{
            transform: `translate(${gutter + x(active) + 12}px, 12px)${x(active) > plot - 180 ? ' translateX(calc(-100% - 24px))' : ''}`,
          }}
        >
          <span>{formatTime(start + active * step)}</span>
          {lines.map(line => (
            <span key={line.label}>
              {line.label} {formatValue(line.values[active]!)}
            </span>
          ))}
        </div>
      )}
      <span aria-live="polite" className={chartSpikeStyles.visuallyHidden}>
        {readout}
      </span>
    </div>
  );
}
