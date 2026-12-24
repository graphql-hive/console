import type { ReactElement, ReactNode } from 'react';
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
  /** At the end of the head, such as the period the stats cover: "last 7 days". */
  meta?: ReactNode;
  labels: StatsBlockLabels;
};

/**
 * A row of stats in a block. Figma's Block / Insights / Traffic, Latency & errors, This client,
 * Saved filters summary and Manage instance's Totals are this block with their own stats and name.
 * While loading it shows one skeleton per stat.
 */
export function StatsBlock({
  state = 'populated',
  items,
  meta,
  labels,
  variant = 'tray',
  ...options
}: StatsBlockProps): ReactElement {
  return (
    <DataBlock
      {...options}
      variant={variant}
      label={labels.title}
      meta={state === 'loading' ? undefined : meta}
      state={state}
      labels={labels}
      skeleton="stat"
      skeletonCount={items.length}
    >
      <StatGroup items={items} />
    </DataBlock>
  );
}
