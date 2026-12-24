import type { ReactElement, ReactNode } from 'react';
import { TimeSeries, type TimeSeriesProps } from '../../data/time-series/time-series';
import {
  DataBlock,
  type DataBlockLabels,
  type DataBlockOptions,
  type DataBlockState,
} from '../block/data-block';

export type InstanceOperationsBlockLabels = DataBlockLabels & {
  /** The block's name: "Collected operations". */
  title: string;
  /** What `no-data` says: nothing was collected in the period, or nothing matches the filters. */
  noData: string;
};

export type InstanceOperationsBlockProps = DataBlockOptions & {
  /** `no-data` is a period or a filter with no operations in it. */
  state?: DataBlockState | 'no-data';
  /** The operations the instance collected over the period. Left out while there is none to draw. */
  chart?: TimeSeriesProps;
  /** The period the chart covers, at the end of the head: "last 7 days". */
  period?: ReactNode;
  labels: InstanceOperationsBlockLabels;
};

/** Figma's Block / Collected operations on Manage instance: one series over the period. */
export function InstanceOperationsBlock({
  state = 'populated',
  chart,
  period,
  labels,
  variant = 'panel',
  ...options
}: InstanceOperationsBlockProps): ReactElement {
  const noData = state === 'no-data' || chart === undefined;
  return (
    <DataBlock
      {...options}
      variant={variant}
      label={labels.title}
      meta={state === 'loading' ? undefined : period}
      state={noData && (state === 'populated' || state === 'no-data') ? 'empty' : state}
      labels={labels}
      skeleton="chart"
      empty={{ text: labels.noData }}
    >
      {chart ? <TimeSeries {...chart} /> : null}
    </DataBlock>
  );
}
