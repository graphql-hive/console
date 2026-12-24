import type { ReactElement, ReactNode } from 'react';
import { Facts, type FactEntry } from '@graphql-hive/honeycomb-primitives';
import { Table, type TableColumn, type TableStatus } from '../../data/table/table';
import { EmptyState } from '../../layouts/empty-state/empty-state';
import { Block, type BlockProps } from '../block/block';
import { notificationsStyles as styles } from './notifications.css';

export type DeliveryRow = {
  id: string;
  /** "17 Nov 23:44:02". */
  time: string;
  /** What it was about: "Metric alert", "Invitation". */
  event: string;
  /** A channel's target or an email's recipient. */
  where: string;
  /** What came back: "200 OK", "503 Service Unavailable", "Timed out". */
  result: TableStatus;
  /** "1.2s". */
  duration: string;
  /** Which try this was, when it wasn't the first: "3", "2 of 5". */
  attempt?: string;
  /** What Hive sent with it, in two lists side by side: ids and headers, never the body. */
  facts: readonly [readonly FactEntry[], readonly FactEntry[]];
};

export type DeliveriesBlockLabels = {
  /** The block's name: "Deliveries", "Emails". */
  title: string;
  columns: {
    time: string;
    event: string;
    /** "Target" for a channel, "Recipient" for emails. */
    where: string;
    result: string;
    duration: string;
    attempt: string;
  };
  /** Names the tray under an open delivery: "What Hive sent". */
  details: string;
  loadMore: string;
};

export type DeliveriesBlockProps = Pick<
  BlockProps,
  'variant' | 'onVariantChange' | 'styleLabels'
> & {
  /** `channel` is what one channel was sent; `email` is the emails Hive sent, with wider columns. */
  kind: 'channel' | 'email';
  state?: 'populated' | 'loading';
  /** Newest first. */
  deliveries: readonly DeliveryRow[];
  /**
   * What to say when there are none. With a `title` it takes the table's place; without one it is
   * a line under the column heads, for a log that is empty or can't be read right now.
   */
  empty: { title?: string; message: ReactNode };
  /** The delivery whose details show under its row. */
  openId?: string;
  /** A row was chosen: its id, or nothing when the open one was chosen again. */
  onOpenChange: (id: string | undefined) => void;
  /** Beside Load more: "Showing the latest 7 of 46". */
  showing?: ReactNode;
  /** Asks for older deliveries. Leave it out when there are none. */
  onLoadMore?: () => void;
  loadingMore?: boolean;
  labels: DeliveriesBlockLabels;
};

const widths = {
  channel: { time: 116, event: 112, where: 176, duration: 80, attempt: 76 },
  email: { time: 150, event: 160, where: 300, duration: 90, attempt: 80 },
} as const;

function DeliveryDetails({
  facts,
  label,
}: Pick<DeliveryRow, 'facts'> & { label: string }): ReactElement {
  return (
    <div className={styles.details}>
      <Block variant="tray" label={label}>
        <div className={styles.facts}>
          {facts.map((items, index) => (
            <div key={index} className={styles.factsColumn}>
              <Facts items={items} density="dense" />
            </div>
          ))}
        </div>
      </Block>
    </div>
  );
}

/**
 * Figma's Deliveries and Emails blocks: a log of what Hive sent, newest first. A row opens
 * DeliveryDetails under it.
 */
export function DeliveriesBlock({
  kind,
  state = 'populated',
  deliveries,
  empty,
  openId,
  onOpenChange,
  showing,
  onLoadMore,
  loadingMore = false,
  labels,
  ...style
}: DeliveriesBlockProps): ReactElement {
  const width = widths[kind];
  const email = kind === 'email';
  const columns: TableColumn<DeliveryRow>[] = [
    {
      key: 'time',
      header: labels.columns.time,
      width: width.time,
      font: 'code',
      tone: 'secondary',
      value: row => row.time,
    },
    {
      key: 'event',
      header: labels.columns.event,
      width: width.event,
      font: 'interface',
      value: row => row.event,
    },
    {
      key: 'where',
      header: labels.columns.where,
      width: width.where,
      font: email ? 'code' : 'interface',
      tone: email ? 'primary' : 'secondary',
      value: row => row.where,
    },
    { key: 'result', header: labels.columns.result, kind: 'status', status: row => row.result },
    {
      key: 'duration',
      header: labels.columns.duration,
      width: width.duration,
      align: email ? undefined : 'end',
      font: 'code',
      tone: 'secondary',
      value: row => row.duration,
    },
    {
      key: 'attempt',
      header: labels.columns.attempt,
      width: width.attempt,
      align: email ? undefined : 'end',
      font: 'interface',
      tone: 'secondary',
      value: row => row.attempt,
    },
  ];
  const none = state === 'populated' && deliveries.length === 0;

  return (
    <Block variant="panel" {...style} label={labels.title} loading={state === 'loading'}>
      {none && empty.title ? (
        <EmptyState size="block" title={empty.title}>
          {empty.message}
        </EmptyState>
      ) : (
        <Table
          label={labels.title}
          density="comfortable"
          columns={columns}
          rows={deliveries}
          rowKey={row => row.id}
          rowDetail={row =>
            row.id === openId ? <DeliveryDetails facts={row.facts} label={labels.details} /> : null
          }
          onRowToggle={row => onOpenChange(row.id === openId ? undefined : row.id)}
          empty={{ message: empty.message }}
          footer={
            !none && (showing || onLoadMore)
              ? {
                  text: showing,
                  action: onLoadMore
                    ? { label: labels.loadMore, disabled: loadingMore, onClick: onLoadMore }
                    : undefined,
                }
              : undefined
          }
        />
      )}
    </Block>
  );
}
