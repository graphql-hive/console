import { useEffect, useMemo, useState, type ReactElement } from 'react';
import type { HeatmapSpikeProps } from './types';
import { useWidth } from './use-width';
import { chartSpikeStyles } from './chart-spike.css';

// Figma's Latency heatmap: rows 16.5px apart with 1px between cells and a 1.5px corner.
const rowPitch = 16.5;

/** A heatmap: a pollen cell with the line color over it by share. */
export function Heatmap({ label, columns, rows, cells, onReady }: HeatmapSpikeProps): ReactElement {
  const [element, width] = useWidth<HTMLDivElement>();
  const [active, setActive] = useState<number>();
  const pitch = width / columns;
  const height = rows * rowPitch + 4;
  const place = (column: number, row: number) => ({
    x: column * pitch + 0.5,
    y: (rows - 1 - row) * rowPitch + 0.5,
    width: Math.max(0, pitch - 1),
    height: rowPitch - 1,
    rx: 1.5,
  });

  useEffect(() => {
    if (width > 0) {
      const frame = requestAnimationFrame(() => onReady?.());
      return () => cancelAnimationFrame(frame);
    }
  }, [width > 0]);

  const marks = useMemo(
    () =>
      width > 0
        ? cells.map((cell, index) => {
            const box = place(cell.column, cell.row);
            return (
              <g key={index} data-index={index}>
                <rect {...box} className={chartSpikeStyles.heatCell} />
                <rect {...box} className={chartSpikeStyles.heatShade} opacity={cell.share} />
              </g>
            );
          })
        : null,
    [width, columns, rows, cells],
  );

  const current = active === undefined ? undefined : cells[active];
  const readout = current
    ? `Column ${current.column + 1}, row ${current.row + 1}: ${Math.round(current.share * 100)}%`
    : '';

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
        const by = { ArrowRight: [1, 0], ArrowLeft: [-1, 0], ArrowUp: [0, 1], ArrowDown: [0, -1] }[
          event.key
        ];
        if (by) {
          event.preventDefault();
          move(by[0]!, by[1]!);
        } else if (event.key === 'Escape') {
          setActive(undefined);
        }
      }}
      onBlur={() => setActive(undefined)}
    >
      <svg
        width={width}
        height={height}
        className={chartSpikeStyles.svg}
        aria-hidden
        onPointerMove={event => {
          const group = (event.target as Element).closest('[data-index]');
          setActive(group ? Number(group.getAttribute('data-index')) : undefined);
        }}
        onPointerLeave={() => setActive(undefined)}
      >
        {marks}
        {current ? (
          <rect {...place(current.column, current.row)} className={chartSpikeStyles.heatActive} />
        ) : null}
      </svg>
      {current ? (
        <div
          className={chartSpikeStyles.tooltip}
          style={{
            transform: `translate(${place(current.column, current.row).x + pitch + 8}px, ${place(current.column, current.row).y}px)${current.column > columns * 0.7 ? ` translateX(calc(-100% - ${pitch + 16}px))` : ''}`,
          }}
        >
          {readout}
        </div>
      ) : null}
      <span aria-live="polite" className={chartSpikeStyles.visuallyHidden}>
        {readout}
      </span>
    </div>
  );
}
