import { useMemo, useState, type ReactElement } from 'react';
import { ChartFrame } from '../chart/chart-frame';
import { ChartAxes, chartFooter, chartGutter } from '../chart/chart-parts';
import { useSize } from '../chart/use-width';
import { Legend } from '../legend/legend';
import type { TimeSeriesHeatmapProps } from './time-series';
import { timeSeriesStyles } from './time-series.css';

// Figma's Latency heatmap: rows 16.5px apart with 1px between cells and a 1.5px corner.
const rowPitchFrom = 16.5;

/** A pollen cell with the line color over it by share. */
export function Heatmap({
  label,
  columns,
  rows,
  cells,
  yTicks,
  xTicks,
  formatCell,
  height: heightProp,
  legendNote,
  onReady,
}: TimeSeriesHeatmapProps): ReactElement {
  const [element, width, frameHeight] = useSize<HTMLDivElement>();
  const fill = heightProp === 'fill';
  const footer = xTicks?.length ? chartFooter : 4;
  // A heatmap that fills its container gets taller rows, never shorter ones.
  const rowPitch = fill ? Math.max(rowPitchFrom, (frameHeight - footer) / rows) : rowPitchFrom;
  const [active, setActive] = useState<number>();
  const gutter = yTicks?.length ? chartGutter : 0;
  const plot = Math.max(0, width - gutter);
  const pitch = plot / columns;
  const cellsHeight = rows * rowPitch;
  const height = cellsHeight + footer;
  const place = (column: number, row: number) => ({
    x: gutter + column * pitch + 0.5,
    y: (rows - 1 - row) * rowPitch + 0.5,
    width: Math.max(0, pitch - 1),
    height: rowPitch - 1,
    rx: 1.5,
  });

  const marks = useMemo(
    () =>
      width > 0
        ? cells.map((cell, index) => {
            const box = place(cell.column, cell.row);
            return (
              <g key={index} data-index={index}>
                <rect {...box} className={timeSeriesStyles.heatCell} />
                <rect {...box} className={timeSeriesStyles.heatShade} opacity={cell.share} />
              </g>
            );
          })
        : null,
    [width, gutter, columns, rows, cells, rowPitch],
  );

  const current = active === undefined ? undefined : cells[active];
  const readout = current ? formatCell(current) : '';

  const move = (columnBy: number, rowBy: number) => {
    const from = current ?? cells[0]!;
    const column = Math.max(0, Math.min(columns - 1, from.column + columnBy));
    const row = Math.max(0, Math.min(rows - 1, from.row + rowBy));
    // The nearest drawn cell in the column, since empty cells aren't drawn.
    let best: number | undefined;
    for (const [index, cell] of cells.entries()) {
      if (
        cell.column === column &&
        (best === undefined || Math.abs(cell.row - row) < Math.abs(cells[best]!.row - row))
      ) {
        best = index;
      }
    }
    setActive(best ?? active);
  };

  const keys: Record<string, [number, number]> = {
    ArrowRight: [1, 0],
    ArrowLeft: [-1, 0],
    ArrowUp: [0, 1],
    ArrowDown: [0, -1],
  };

  return (
    <div className={fill ? timeSeriesStyles.fill : timeSeriesStyles.root}>
      <ChartFrame
        label={label}
        frameRef={element}
        width={width}
        height={height}
        fillFrom={fill ? rows * rowPitchFrom + footer : undefined}
        readout={readout}
        onReady={onReady}
        onLeave={() => setActive(undefined)}
        onKey={key => {
          const by = keys[key];
          if (by) {
            move(by[0], by[1]);
          }
          return by !== undefined;
        }}
        onPointerMove={event => {
          const group = (event.target as Element).closest('[data-index]');
          setActive(group ? Number(group.getAttribute('data-index')) : undefined);
        }}
        tooltip={
          current
            ? {
                x: place(current.column, current.row).x,
                y: place(current.column, current.row).y,
                width: pitch,
                gap: 8,
                flip: current.column > columns * 0.7,
                content: readout,
              }
            : undefined
        }
      >
        {yTicks?.length || xTicks?.length ? (
          <g transform={`translate(${gutter - chartGutter} 0)`}>
            <ChartAxes
              width={plot}
              height={cellsHeight}
              yTicks={yTicks ?? []}
              xTicks={xTicks}
              lines={false}
            />
          </g>
        ) : null}
        {marks}
        {current ? (
          <rect {...place(current.column, current.row)} className={timeSeriesStyles.heatActive} />
        ) : null}
      </ChartFrame>
      {legendNote === undefined ? null : (
        <div className={gutter ? timeSeriesStyles.legend : undefined}>
          <Legend items={[]} note={legendNote} />
        </div>
      )}
    </div>
  );
}
