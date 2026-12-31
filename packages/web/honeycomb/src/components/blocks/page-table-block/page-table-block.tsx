import type { ReactElement, ReactNode } from 'react';
import type { useRender } from '@base-ui/react/use-render';
import {
  Banner,
  SegmentedControl,
  Select,
  Stack,
  type SegmentedControlProps,
  type SelectProps,
} from '@graphql-hive/honeycomb-primitives';
import { Table, type TableColumn, type TableProps } from '../../data/table/table';
import { FilterRow, type FilterRowProps } from '../../filters/filter-row/filter-row';
import { ControlsRow } from '../../layouts/controls-row/controls-row';
import { Block, type BlockProps } from '../block/block';
import { pageTableBlockStyles as styles } from './page-table-block.css';

/** A row of a page's table: a link to its own page. */
export type PageTableRow = {
  id: string;
  /** The row's own page. */
  href?: string;
  /** The router's link for the row, such as TanStack's `<Link to="…" />`. */
  render?: useRender.RenderProp;
};

/** An All or Failed switch at the end of the controls row. */
export type PageTableQuickFilter = Pick<
  SegmentedControlProps,
  'value' | 'onValueChange' | 'options'
> & {
  /** Names the switch for assistive technology. */
  label: string;
};

/** A pick of one value at the start of the controls row, such as a ticket's status. */
export type PageTableSelect = Pick<
  SelectProps,
  'aria-label' | 'value' | 'onValueChange' | 'options'
> & { id: string };

export type PageTableBlockProps<Row extends PageTableRow> = Pick<
  BlockProps,
  'variant' | 'onVariantChange' | 'styleLabels' | 'count'
> & {
  /** `error` puts a Banner with Retry in the block's place. */
  state?: 'list' | 'loading' | 'error';
  label: string;
  columns: readonly TableColumn<Row>[];
  rows: readonly Row[];
  filter?: FilterRowProps;
  /** Selects in the Filter row's place, for a list narrowed by a value or two. */
  selects?: readonly PageTableSelect[];
  quickFilter?: PageTableQuickFilter;
  /** How many rows are showing, at the end of the table: "Showing 20 of 148". */
  showing?: ReactNode;
  /** Shows the next page, from the table's footer. */
  onLoadMore?: () => void;
  /** Figma draws no Load more in progress: the button is disabled while it loads. */
  loadingMore?: boolean;
  /** Placeholder rows drawn while the first page loads. */
  loadingRows?: number;
  empty?: TableProps<Row>['empty'];
  onRetry?: () => void;
  /** `error` and `retry` are for the `error` state. */
  labels: { loadMore: string; error?: ReactNode; retry?: string };
};

/**
 * A page's main table: the Filter row or selects and a switch over them, the rows as links, and
 * Load more under them. A failed load takes the block's place with a Banner.
 */
export function PageTableBlock<Row extends PageTableRow>({
  state = 'list',
  label,
  columns,
  rows,
  filter,
  selects,
  quickFilter,
  showing,
  onLoadMore,
  loadingMore = false,
  loadingRows = 6,
  empty,
  onRetry,
  labels,
  variant = 'panel',
  ...style
}: PageTableBlockProps<Row>): ReactElement {
  if (state === 'error') {
    return (
      <Banner
        tone="danger"
        action={onRetry && labels.retry ? { label: labels.retry, onClick: onRetry } : undefined}
      >
        {labels.error}
      </Banner>
    );
  }
  const loading = state === 'loading';
  return (
    <Stack gap={4}>
      {filter || selects || quickFilter ? (
        <ControlsRow
          leading={
            filter ? (
              <FilterRow {...filter} />
            ) : selects ? (
              selects.map(({ id, ...select }) => (
                <div key={id} className={styles.select}>
                  <Select {...select} />
                </div>
              ))
            ) : undefined
          }
          trailing={
            quickFilter ? (
              <SegmentedControl
                aria-label={quickFilter.label}
                value={quickFilter.value}
                onValueChange={quickFilter.onValueChange}
                options={quickFilter.options}
              />
            ) : undefined
          }
        />
      ) : null}
      <Block {...style} variant={variant} label={label}>
        <Table
          label={label}
          density="comfortable"
          columns={columns}
          rows={rows}
          rowKey={row => row.id}
          rowHref={row => row.href}
          rowRender={row => row.render}
          loading={loading ? loadingRows : undefined}
          empty={empty}
          footer={
            loading || rows.length === 0 || (!showing && !onLoadMore)
              ? undefined
              : {
                  text: showing,
                  action: onLoadMore
                    ? { label: labels.loadMore, onClick: onLoadMore, disabled: loadingMore }
                    : undefined,
                }
          }
        />
      </Block>
    </Stack>
  );
}
