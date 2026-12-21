import type { ReactElement } from 'react';
import {
  DataBlock,
  type DataBlockLabels,
  type DataBlockOptions,
  type DataBlockState,
} from '../block/data-block';
import { PriceTable, type PriceTableProps } from './price-table';

export type PriceBlockProps = DataBlockOptions &
  Pick<PriceTableProps, 'rows' | 'total'> & {
    state?: DataBlockState;
    labels: DataBlockLabels &
      Omit<PriceTableProps['labels'], 'table'> & {
        /** The block's name: "What you pay". */
        title: string;
      };
  };

/** The price table of the organization's plan. */
export function PriceBlock({
  state = 'populated',
  rows,
  total,
  labels,
  variant = 'open',
  ...options
}: PriceBlockProps): ReactElement {
  return (
    <DataBlock
      {...options}
      variant={variant}
      label={labels.title}
      state={state}
      labels={labels}
      skeleton="rows"
    >
      <PriceTable rows={rows} total={total} labels={{ ...labels, table: labels.title }} />
    </DataBlock>
  );
}
