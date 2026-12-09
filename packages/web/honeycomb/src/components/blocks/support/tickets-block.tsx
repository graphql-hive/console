import type { ReactElement, ReactNode } from 'react';
import { useRender } from '@base-ui/react/use-render';
import { Banner } from '@graphql-hive/honeycomb-primitives';
import {
  Table,
  type TableColumn,
  type TableStatus,
  type TableTextTone,
} from '../../data/table/table';
import { FilterRow, type FilterRowProps } from '../../filters/filter-row/filter-row';
import { ControlsRow } from '../../layouts/controls-row/controls-row';
import { EmptyState } from '../../layouts/empty-state/empty-state';
import { BlockMessage } from '../block-message/block-message';
import { Block, type BlockProps } from '../block/block';
import { supportStyles as styles } from './support.css';

export type TicketRow = {
  id: string;
  /** "#4821". */
  number: string;
  subject: string;
  /** The member who opened it. */
  openedBy: string;
  /** "Open", "Solved". */
  status: TableStatus;
  /** "Urgent", "High", "Normal". `danger` marks the one that can't wait. */
  priority: { label: string; tone?: TableTextTone };
  /** "12 min ago", "12 Nov". */
  updated: string;
  /** Quiets the row: nothing is waiting on anyone. */
  solved?: boolean;
  href: string;
  /** The router's link for the ticket, such as TanStack's `<Link to="…" />`. */
  render?: useRender.RenderProp;
};

export type TicketsBlockLabels = {
  /** The block's name: "Tickets". */
  title: string;
  columns: {
    number: string;
    subject: string;
    openedBy: string;
    status: string;
    priority: string;
    updated: string;
  };
  empty: { title: string; body: ReactNode; action: string };
  /** What went wrong and what it didn't touch. */
  error: ReactNode;
  retry: string;
  /** The permission that is missing, and who can add it. */
  noAccess: ReactNode;
  /** For an install without ticket support. */
  unavailable: ReactNode;
  loadMore: string;
};

export type TicketsBlockProps = Pick<BlockProps, 'variant' | 'onVariantChange' | 'styleLabels'> & {
  /**
   * `empty` has no tickets yet, `error` couldn't reach the support desk, `no-access` is a role
   * without the permission and `unavailable` an install without ticket support.
   */
  state?: 'list' | 'empty' | 'loading' | 'error' | 'no-access' | 'unavailable';
  /** Newest activity first. */
  tickets: readonly TicketRow[];
  /** How many tickets there are, in a chip after the name. */
  count?: ReactNode;
  /** The Filter button and its chips, over the list. */
  filter?: FilterRowProps;
  /** Under the list when there are more: "Showing 20 of 147". */
  showing?: ReactNode;
  onLoadMore?: () => void;
  loadingMore?: boolean;
  /** Starts a new ticket, from the empty list. */
  onCreate: () => void;
  onRetry: () => void;
  labels: TicketsBlockLabels;
};

const quiet = (row: TicketRow, tone: TableTextTone): TableTextTone =>
  row.solved ? 'tertiary' : tone;

function columns(labels: TicketsBlockLabels['columns']): TableColumn<TicketRow>[] {
  return [
    {
      key: 'number',
      header: labels.number,
      width: 64,
      font: 'code',
      tone: row => quiet(row, 'secondary'),
      value: row => row.number,
    },
    {
      key: 'subject',
      header: labels.subject,
      font: 'interface',
      tone: row => quiet(row, 'primary'),
      value: row => row.subject,
    },
    {
      key: 'openedBy',
      header: labels.openedBy,
      width: 120,
      font: 'interface',
      tone: row => quiet(row, 'secondary'),
      value: row => row.openedBy,
    },
    { key: 'status', header: labels.status, width: 96, kind: 'status', status: row => row.status },
    {
      key: 'priority',
      header: labels.priority,
      width: 96,
      font: 'interface',
      tone: row => quiet(row, row.priority.tone ?? 'secondary'),
      value: row => row.priority.label,
    },
    {
      key: 'updated',
      header: labels.updated,
      width: 120,
      align: 'end',
      font: 'interface',
      tone: row => quiet(row, 'secondary'),
      value: row => row.updated,
    },
  ];
}

/**
 * Figma's Tickets block: every ticket the organization has opened with the Hive team. A failed
 * load takes the whole block's place with a Banner, since the tickets come from the support desk
 * and can fail while the rest of the page works.
 */
export function TicketsBlock({
  state = 'list',
  tickets,
  count,
  filter,
  showing,
  onLoadMore,
  loadingMore = false,
  onCreate,
  onRetry,
  labels,
  ...style
}: TicketsBlockProps): ReactElement {
  if (state === 'error') {
    return (
      <Banner tone="danger" action={{ label: labels.retry, onClick: onRetry }}>
        {labels.error}
      </Banner>
    );
  }
  if (state === 'empty') {
    return (
      <EmptyState
        size="page"
        title={labels.empty.title}
        action={{ label: labels.empty.action, onClick: onCreate }}
      >
        {labels.empty.body}
      </EmptyState>
    );
  }
  if (state !== 'list') {
    return (
      <Block variant="panel" {...style} label={labels.title} loading={state === 'loading'}>
        {state === 'loading' ? null : (
          <div className={styles.message}>
            <BlockMessage kind={state}>
              {state === 'no-access' ? labels.noAccess : labels.unavailable}
            </BlockMessage>
          </div>
        )}
      </Block>
    );
  }
  // Figma draws no Load more in progress: a disabled button is a stand-in.
  const more = onLoadMore
    ? { label: labels.loadMore, onClick: onLoadMore, disabled: loadingMore }
    : undefined;
  return (
    <div className={styles.tickets}>
      {filter ? <ControlsRow leading={<FilterRow {...filter} />} /> : null}
      <Block variant="panel" {...style} label={labels.title} count={count}>
        <Table
          label={labels.title}
          density="comfortable"
          columns={columns(labels.columns)}
          rows={tickets}
          rowKey={row => row.id}
          rowHref={row => row.href}
          rowRender={row => row.render}
          footer={showing || more ? { text: showing, action: more } : undefined}
        />
      </Block>
    </div>
  );
}
