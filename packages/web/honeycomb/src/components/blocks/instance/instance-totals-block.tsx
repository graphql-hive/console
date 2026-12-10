import type { ReactElement, ReactNode } from 'react';
import { BlockSkeleton } from '../block/block-skeleton';
import { DataBlock, type DataBlockLabels, type DataBlockOptions } from '../block/data-block';
import { StatGroup, type StatGroupEntry } from '../stat-group/stat-group';
import { instanceStyles } from './instance.css';

export type InstanceTotalsBlockLabels = DataBlockLabels & {
  /** The block's name: "Totals". */
  title: string;
};

export type InstanceTotalsBlockProps = DataBlockOptions & {
  /** `loading` keeps the block's name and shows one skeleton per stat. */
  state?: 'populated' | 'loading';
  /** One stat per thing the instance counts. While loading only their number matters. */
  items: readonly StatGroupEntry[];
  /** The period the totals cover, at the end of the head: "last 7 days". */
  period?: ReactNode;
  labels: InstanceTotalsBlockLabels;
};

function InstanceTotalsBlockSkeleton(): ReactElement {
  return (
    <div className={instanceStyles.loadingStat}>
      <BlockSkeleton kind="stat" />
    </div>
  );
}

/** Figma's Block / Totals on Manage instance: what the whole instance holds, in one row of stats. */
export function InstanceTotalsBlock({
  state = 'populated',
  items,
  period,
  labels,
  variant = 'tray',
  ...options
}: InstanceTotalsBlockProps): ReactElement {
  const loading = state === 'loading';
  return (
    <DataBlock
      {...options}
      variant={variant}
      label={labels.title}
      meta={loading ? undefined : period}
      state="populated"
      labels={labels}
    >
      {loading ? (
        <div className={instanceStyles.loadingStats} aria-busy>
          {items.map((_, index) => (
            <InstanceTotalsBlockSkeleton key={index} />
          ))}
        </div>
      ) : (
        <StatGroup items={items} />
      )}
    </DataBlock>
  );
}
