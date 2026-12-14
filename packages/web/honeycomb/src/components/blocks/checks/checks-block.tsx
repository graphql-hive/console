import type { ReactElement, ReactNode } from 'react';
import { useRender } from '@base-ui/react/use-render';
import { type SegmentedControlProps } from '@graphql-hive/honeycomb-primitives';
import { type TableColumn, type TableStatus } from '../../data/table/table';
import { type FilterRowProps } from '../../filters/filter-row/filter-row';
import type { BlockMessageProps } from '../block-message/block-message';
import { type BlockProps } from '../block/block';
import { PageTableBlock } from '../page-table-block/page-table-block';

export type CheckRow = {
  id: string;
  /** The check's short id: "e7b40d2". */
  check: string;
  /** "Failed", "Approved", "Passed". */
  result: TableStatus;
  /** What the check found, in a few words: "2 unapproved breaking changes, 6 safe". */
  found: ReactNode;
  /** The subgraph the check ran for. Left out on a Monolith. */
  subgraph?: string;
  author: string;
  /** The pull request or branch the check came from: "acme/api#412". */
  context?: string;
  /** "4 min ago", "Yesterday". */
  when: string;
  href?: string;
  /** The router's link for the check, such as TanStack's `<Link to="…" />`. */
  render?: useRender.RenderProp;
};

export type ChecksBlockLabels = {
  /** The block's name: "Checks". */
  title: string;
  /** `subgraph` is "Subgraph", or "Service" on a Stitching project. Leave it out on a Monolith. */
  columns: {
    check: string;
    result: string;
    found: string;
    subgraph?: string;
    author: string;
    context: string;
    when: string;
  };
  /** What went wrong and what it didn't touch. */
  error: ReactNode;
  retry: string;
  loadMore: string;
};

export type ChecksBlockProps = Pick<BlockProps, 'variant' | 'onVariantChange' | 'styleLabels'> & {
  state?: 'list' | 'loading' | 'error';
  /** Newest first. */
  checks: readonly CheckRow[];
  /** The Filter button and its chips, over the list. */
  filter?: FilterRowProps;
  /** The quick filter at the row's end: All or Failed. */
  quickFilter?: Pick<SegmentedControlProps, 'value' | 'onValueChange' | 'options'> & {
    /** Names the switch for assistive technology: "Result". */
    label: string;
  };
  /** Under the list: "Showing the latest 20". */
  showing?: ReactNode;
  /** Leave it out when every check is shown. */
  onLoadMore?: () => void;
  loadingMore?: boolean;
  /** In place of the rows when the filters leave none. */
  empty?: { message: ReactNode; action?: BlockMessageProps['action'] };
  onRetry: () => void;
  labels: ChecksBlockLabels;
};

function columns(labels: ChecksBlockLabels['columns']): TableColumn<CheckRow>[] {
  return [
    {
      key: 'check',
      header: labels.check,
      width: 80,
      font: 'code',
      tone: 'tertiary',
      value: row => row.check,
    },
    { key: 'result', header: labels.result, width: 104, kind: 'status', status: row => row.result },
    {
      key: 'found',
      header: labels.found,
      font: 'interface',
      tone: 'primary',
      value: row => row.found,
    },
    ...(labels.subgraph
      ? [
          {
            key: 'subgraph',
            header: labels.subgraph,
            width: 136,
            kind: 'labels' as const,
            labels: (row: CheckRow) => (row.subgraph ? [{ label: row.subgraph }] : []),
          },
        ]
      : []),
    {
      key: 'author',
      header: labels.author,
      width: 112,
      font: 'interface',
      tone: 'secondary',
      value: row => row.author,
    },
    {
      key: 'context',
      header: labels.context,
      width: 176,
      font: 'interface',
      tone: 'secondary',
      value: row => row.context,
    },
    {
      key: 'when',
      header: labels.when,
      width: 104,
      align: 'end',
      font: 'interface',
      tone: 'secondary',
      value: row => row.when,
    },
  ];
}

/**
 * Figma's Checks block: the latest schema checks of a target, newest first, each a link to its
 * page, under the Filter row and the All or Failed switch. A failed load takes the block's place
 * with a Banner.
 */
export function ChecksBlock({
  state = 'list',
  checks,
  filter,
  quickFilter,
  showing,
  onLoadMore,
  loadingMore = false,
  empty,
  onRetry,
  labels,
  variant = 'panel',
  ...style
}: ChecksBlockProps): ReactElement {
  return (
    <PageTableBlock
      {...style}
      variant={variant}
      state={state}
      label={labels.title}
      columns={columns(labels.columns)}
      rows={checks}
      filter={filter}
      quickFilter={quickFilter}
      showing={showing}
      onLoadMore={onLoadMore}
      loadingMore={loadingMore}
      loadingRows={8}
      empty={empty}
      onRetry={onRetry}
      labels={labels}
    />
  );
}
