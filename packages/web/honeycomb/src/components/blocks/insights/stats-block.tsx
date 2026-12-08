import type { ReactElement } from 'react';
import {
  DataBlock,
  type DataBlockLabels,
  type DataBlockOptions,
  type DataBlockState,
} from '../block/data-block';
import { StatGroup, type StatGroupEntry } from '../stat-group/stat-group';

export type StatsBlockLabels = DataBlockLabels & {
  /** The block's name: "Traffic". */
  title: string;
};

export type StatsBlockProps = DataBlockOptions & {
  state?: DataBlockState;
  /** The stats. For a range with no requests in it, pass each one with a dash for its value. */
  items: readonly StatGroupEntry[];
  labels: StatsBlockLabels;
};

/**
 * A row of stats in a block. Figma's Block / Insights / Traffic, Latency & errors, This client and
 * Saved filters summary are this block with their own stats and name.
 */
export function StatsBlock({
  state = 'populated',
  items,
  labels,
  variant = 'tray',
  ...options
}: StatsBlockProps): ReactElement {
  return (
    <DataBlock
      {...options}
      variant={variant}
      label={labels.title}
      state={state}
      labels={labels}
      skeleton="stat"
    >
      <StatGroup items={items} />
    </DataBlock>
  );
}
