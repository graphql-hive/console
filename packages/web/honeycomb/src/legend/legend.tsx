import type { ReactElement, ReactNode } from 'react';
import { seriesColorStyles, type SeriesColor } from '../chart/series-color.css';
import { legendStyles } from './legend.css';

export type LegendEntry = {
  label: ReactNode;
  /** The series' color: `accent`, `danger`, `muted` for a reference series, `other`, or 1 to 6. */
  color: SeriesColor;
};

export type LegendProps = {
  items: readonly LegendEntry[];
  /** One line after the series, such as why a dip is normal. */
  note?: ReactNode;
};

/** Names a chart's series: a swatch and a name each, then an optional note. */
export function Legend({ items, note }: LegendProps): ReactElement {
  return (
    <div className={legendStyles.legend}>
      <ul className={legendStyles.items}>
        {items.map((item, index) => (
          <li key={index} className={legendStyles.item}>
            <span
              className={`${legendStyles.swatch} ${seriesColorStyles.background[item.color]}`}
            />
            {item.label}
          </li>
        ))}
      </ul>
      {note === undefined ? null : <span className={legendStyles.note}>{note}</span>}
    </div>
  );
}
