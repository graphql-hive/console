import type { ReactElement, ReactNode } from 'react';
import { Sparkline } from '../../data/sparkline/sparkline';
import { Stat, type StatProps } from '../../data/stat/stat';
import { statGroupStyles } from './stat-group.css';

export type StatGroupEntry = StatProps & {
  /** The stat over the period, oldest first, drawn as a line under it. */
  trend?: readonly number[];
  /** What the trend shows, for assistive technology. */
  trendLabel?: string;
};

export type StatGroupProps = {
  /** `row` packs the stats to the start with a rule between; `grid` is two by two, for a narrow block. */
  layout?: 'row' | 'grid';
  /** Up to five stats in a row, six at `size: 's'`, or seven across a whole Wide page; four in a grid. */
  items: readonly StatGroupEntry[];
  /** What to say under the stats, such as a BlockMessage for a target that has no usage yet. */
  note?: ReactNode;
};

function StatGroupItem({
  group,
  trend,
  trendLabel,
  ...stat
}: StatGroupEntry & { group: 'row' | 'grid' }): ReactElement {
  return (
    <li className={statGroupStyles.cell[group]}>
      <Stat {...stat} />
      {trend ? <Sparkline data={trend} width="fill" label={trendLabel} /> : null}
    </li>
  );
}

/** A few stats that belong together in one block, each optionally with its trend. */
export function StatGroup({ layout = 'row', items, note }: StatGroupProps): ReactElement {
  return (
    <div className={statGroupStyles.root}>
      <ul className={statGroupStyles.list[layout]}>
        {items.map((item, index) => (
          <StatGroupItem key={index} group={layout} {...item} />
        ))}
      </ul>
      {note}
    </div>
  );
}
