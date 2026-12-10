import type { ReactElement, ReactNode } from 'react';
import {
  SearchField,
  type LinkProps,
  type SearchFieldProps,
} from '@graphql-hive/honeycomb-primitives';
import { Table, type TableProps } from '../../data/table/table';
import { BlockMessage } from '../block-message/block-message';
import {
  DataBlock,
  type DataBlockLabels,
  type DataBlockOptions,
  type DataBlockState,
} from '../block/data-block';
import { tableBlockStyles } from './table-block.css';

export type TableBlockLabels = DataBlockLabels & {
  /** The block's name: "Operations". */
  title: string;
  /** Names the table for assistive technology, when the block's name isn't enough. */
  table?: string;
  /** A sentence or two under the head: how the rows are sorted, what a row opens. */
  description?: string;
  /** What `none` says: nothing matched the filter in the range. */
  none?: string;
  editFilter?: string;
};

export type TableBlockProps<Row> = DataBlockOptions &
  Pick<
    TableProps<Row>,
    | 'columns'
    | 'rows'
    | 'rowKey'
    | 'rowHref'
    | 'rowRender'
    | 'rowDetail'
    | 'onRowToggle'
    | 'rowToggles'
    | 'density'
    | 'sort'
    | 'onSortChange'
    | 'empty'
  > & {
    /** `none` is a range or a filter with no rows in it. */
    state?: DataBlockState | 'none';
    /**
     * While loading, keeps the table's headings over this many skeleton rows. Without it the whole
     * block shows its skeleton.
     */
    loadingRows?: number;
    /** How many rows there are in all, in a chip after the name. */
    count?: ReactNode;
    /** A field over the table that narrows the rows by name: "Find an operation". */
    search?: Pick<
      SearchFieldProps,
      'value' | 'onValueChange' | 'label' | 'placeholder' | 'clearLabel'
    >;
    /** What goes under the rows inside the table: "Showing 8 of 42" and Show more. */
    tableFooter?: TableProps<Row>['footer'];
    /** A link under the block to the whole list: "All 38 operations". */
    link?: LinkProps;
    labels: TableBlockLabels;
    /** Opens the filter and the range, from `none`. */
    onEditFilter?: () => void;
  };

/**
 * A table in a block. Figma's Block / Insights / Operations, Client operations and Saved filters
 * are this block with their own columns and rows.
 */
export function TableBlock<Row>({
  state = 'populated',
  loadingRows,
  count,
  search,
  tableFooter,
  link,
  labels,
  onEditFilter,
  variant = 'tray',
  onVariantChange,
  onRetry,
  ...table
}: TableBlockProps<Row>): ReactElement {
  const inTable = state === 'loading' && loadingRows !== undefined;
  return (
    <DataBlock
      variant={variant}
      onVariantChange={onVariantChange}
      onRetry={onRetry}
      label={labels.title}
      count={count}
      state={state === 'none' || inTable ? 'populated' : state}
      labels={labels}
      description={labels.description}
      footer={link}
      message={
        state === 'none' && labels.none !== undefined ? (
          <BlockMessage
            kind="empty"
            icon={false}
            action={
              onEditFilter && labels.editFilter
                ? { label: labels.editFilter, onClick: onEditFilter }
                : undefined
            }
          >
            {labels.none}
          </BlockMessage>
        ) : undefined
      }
    >
      {search ? (
        <div className={tableBlockStyles.search}>
          <SearchField variant="inset" {...search} />
        </div>
      ) : null}
      <Table
        {...table}
        label={labels.table ?? labels.title}
        loading={inTable ? loadingRows : undefined}
        footer={tableFooter}
      />
    </DataBlock>
  );
}
