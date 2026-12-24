import type { ReactElement, ReactNode } from 'react';
import { Row } from '@graphql-hive/honeycomb-primitives';
import { seriesColorStyles, type SeriesColor } from '../chart/series-color.css';
import { legendStyles } from './legend.css';

export type LegendEntry = {
  label: ReactNode;
  /** The series' color: `accent`, `danger`, `muted` for a reference series, `other`, or 1 to 6. */
  color: SeriesColor;
  /** What the swatch stands for: a `line`, a `dashed` line such as a projection, or a `band` of time. */
  look?: 'line' | 'dashed' | 'band';
};

export type LegendProps = {
  items: readonly LegendEntry[];
  /** One line after the series, such as why a dip is normal. */
  note?: ReactNode;
};

function LegendItem({ label, color, look = 'line' }: LegendEntry): ReactElement {
  return (
    <li className={legendStyles.item}>
      <span className={`${legendStyles.swatch[look]} ${seriesColorStyles.background[color]}`} />
      {label}
    </li>
  );
}

/** Names a chart's series: a swatch and a name each, then an optional note. */
export function Legend({ items, note }: LegendProps): ReactElement {
  return (
    <div className={legendStyles.legend}>
      {items.length > 0 ? (
        <Row gap={4} wrap render={<ul />}>
          {items.map((item, index) => (
            <LegendItem key={index} {...item} />
          ))}
        </Row>
      ) : null}
      {note === undefined ? null : <span className={legendStyles.note}>{note}</span>}
    </div>
  );
}
