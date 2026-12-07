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

function LegendItem({ label, color }: LegendEntry): ReactElement {
  return (
    <li className={legendStyles.item}>
      <span className={`${legendStyles.swatch} ${seriesColorStyles.background[color]}`} />
      {label}
    </li>
  );
}

/** Names a chart's series: a swatch and a name each, then an optional note. */
export function Legend({ items, note }: LegendProps): ReactElement {
  return (
    <div className={legendStyles.legend}>
      {items.length > 0 ? (
        <ul className={legendStyles.items}>
          {items.map((item, index) => (
            <LegendItem key={index} {...item} />
          ))}
        </ul>
      ) : null}
      {note === undefined ? null : <span className={legendStyles.note}>{note}</span>}
    </div>
  );
}
