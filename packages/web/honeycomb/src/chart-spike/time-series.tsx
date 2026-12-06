import { useMemo, useState, type ReactElement } from 'react';
import { ChartFrame } from '../chart/chart-frame';
import { ChartAxes, ChartBand, chartFooter, chartGutter, ChartNote } from '../chart/chart-parts';
import { linePoints, nearestIndex, nextIndex } from '../chart/scale';
import { useWidth } from '../chart/use-width';
import { dayLabels, formatTime, formatValue, plotHeight, type TimeSeriesSpikeProps } from './types';
import { chartStyles } from '../chart/chart.css';
import { seriesColorStyles } from '../chart/series-color.css';
import { chartSpikeStyles } from './chart-spike.css';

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
  const [active, setActive] = useState<number>();
  const [frame, width] = useWidth<HTMLDivElement>();
  const plot = Math.max(0, width - chartGutter);
  const count = lines[0]?.values.length ?? 0;
  const x = (index: number) => (index / (count - 1)) * plot;

  const yTicks = useMemo(
    () =>
      Array.from({ length: Math.round(yMax / yStep) + 1 }, (_, index) => ({
        at: (index * yStep) / yMax,
        label: formatValue(index * yStep),
      })),
    [yMax, yStep],
  );

  const marks = useMemo(
    () =>
      plot > 0 ? (
        <>
          <ChartAxes
            width={plot}
            height={plotHeight}
            yTicks={yTicks}
            xTicks={dayLabels(start, step, count)}
          />
          <g transform={`translate(${chartGutter} 0)`}>
            {band ? (
              <ChartBand
                from={x(band.from)}
                to={x(band.to)}
                height={plotHeight}
                label={band.label}
              />
            ) : null}
            {lines.map(line => {
              const path = linePoints(line.values, plot, plotHeight, yMax);
              return (
                <g key={line.label}>
                  {line.area ? (
                    <polygon
                      points={`0,${plotHeight} ${path} ${plot},${plotHeight}`}
                      className={chartSpikeStyles.area}
                    />
                  ) : null}
                  <polyline
                    points={path}
                    className={`${chartStyles.line} ${seriesColorStyles.stroke[line.tone]}`}
                  />
                </g>
              );
            })}
            {note ? (
              <ChartNote
                x={x(note.at)}
                height={plotHeight}
                title={note.title}
                detail={note.detail}
              />
            ) : null}
          </g>
        </>
      ) : null,
    [plot, start, step, lines, yMax, yTicks, band, note, count],
  );

  const readout =
    active === undefined
      ? ''
      : `${formatTime(start + active * step)}: ${lines
          .map(line => `${line.label} ${formatValue(line.values[active]!)}`)
          .join(', ')}`;

  return (
    <ChartFrame
      label={label}
      frameRef={frame}
      width={width}
      height={plotHeight + chartFooter}
      readout={readout}
      onReady={onReady}
      onLeave={() => setActive(undefined)}
      onKey={key => {
        const next = nextIndex(key, active, count, Math.max(1, Math.round(count / 7)));
        if (next !== undefined) {
          setActive(next);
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
                  <span>{formatTime(start + active * step)}</span>
                  {lines.map(line => (
                    <span key={line.label}>
                      {line.label} {formatValue(line.values[active]!)}
                    </span>
                  ))}
                </>
              ),
            }
      }
    >
      {marks}
      <g transform={`translate(${chartGutter} 0)`}>
        {active === undefined ? null : (
          <>
            <line
              x1={x(active)}
              x2={x(active)}
              y1={0}
              y2={plotHeight}
              className={chartStyles.crosshair}
            />
            {lines.map(line => (
              <circle
                key={line.label}
                cx={x(active)}
                cy={plotHeight - (line.values[active]! / yMax) * plotHeight}
                r={3.5}
                className={`${chartStyles.point} ${seriesColorStyles.fill[line.tone]}`}
              />
            ))}
          </>
        )}
        <rect
          width={plot}
          height={plotHeight}
          className={chartStyles.hit}
          onPointerMove={event => {
            const box = event.currentTarget.getBoundingClientRect();
            setActive(nearestIndex((event.clientX - box.left) / box.width, count));
          }}
        />
      </g>
    </ChartFrame>
  );
}
