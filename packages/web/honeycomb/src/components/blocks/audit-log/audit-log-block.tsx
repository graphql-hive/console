import type { ReactElement, ReactNode } from 'react';
import { Facts, type FactEntry } from '@graphql-hive/honeycomb-primitives';
import { Table, type TableColumn } from '../../data/table/table';
import { DataBlock, type DataBlockLabels, type DataBlockOptions } from '../block/data-block';
import { auditLogBlockStyles as styles, whenWidth } from './audit-log-block.css';

export type AuditLogEvent = {
  id: string;
  /** When it happened, as the list shows it: "Today 14:20". */
  when: string;
  /** What happened, in words: "Composition version changed". */
  event: string;
  /** Where, and what changed: "storefront-api / staging, Composition 1 to 2". */
  details?: ReactNode;
  /** Who did it. */
  who: string;
  ip?: string;
  /** What the open event shows under its row, in two lists side by side. */
  facts: readonly [readonly FactEntry[], readonly FactEntry[]];
};

export type AuditLogBlockLabels = DataBlockLabels & {
  /** The block's name, also the table's name for assistive technology: "Audit log". */
  title: string;
  columns: { when: string; event: string; details: string; who: string; ip: string };
  /** In place of the rows when no event matches the filters. */
  noMatch: ReactNode;
  loadMore: string;
};

export type AuditLogBlockProps = DataBlockOptions & {
  state?: 'populated' | 'loading' | 'error';
  /** The events, newest first. */
  events: readonly AuditLogEvent[];
  /** The event whose details show under its row. */
  openId?: string;
  /** A row was chosen: its id, or nothing when the open one was chosen again. */
  onOpenChange: (id: string | undefined) => void;
  /** Beside Load more: "Showing the latest 10". */
  count?: ReactNode;
  /** Asks for older events. Leave it out when there are none. */
  onLoadMore?: () => void;
  loadingMore?: boolean;
  labels: AuditLogBlockLabels;
};

function AuditLogDetails({ facts }: Pick<AuditLogEvent, 'facts'>): ReactElement {
  return (
    <div className={styles.details}>
      {facts.map((items, index) => (
        <div key={index} className={styles.facts}>
          <Facts items={items} density="dense" />
        </div>
      ))}
    </div>
  );
}

/** The audit log: every recorded change, newest first. A row opens the event's details under it. */
export function AuditLogBlock({
  state = 'populated',
  events,
  openId,
  onOpenChange,
  count,
  onLoadMore,
  loadingMore = false,
  labels,
  variant = 'panel',
  ...block
}: AuditLogBlockProps): ReactElement {
  const columns: TableColumn<AuditLogEvent>[] = [
    {
      key: 'when',
      header: labels.columns.when,
      width: whenWidth,
      tone: 'secondary',
      value: event => event.when,
    },
    { key: 'event', header: labels.columns.event, width: 230, value: event => event.event },
    {
      key: 'details',
      header: labels.columns.details,
      tone: 'secondary',
      value: event => event.details,
    },
    {
      key: 'who',
      header: labels.columns.who,
      width: 200,
      tone: 'secondary',
      value: event => event.who,
    },
    {
      key: 'ip',
      header: labels.columns.ip,
      width: 120,
      font: 'code',
      tone: 'tertiary',
      value: event => event.ip,
    },
  ];

  return (
    <DataBlock {...block} state={state} variant={variant} label={labels.title} labels={labels}>
      <Table
        label={labels.title}
        density="comfortable"
        columns={columns}
        rows={events}
        rowKey={event => event.id}
        rowDetail={event => (event.id === openId ? <AuditLogDetails facts={event.facts} /> : null)}
        onRowToggle={event => onOpenChange(event.id === openId ? undefined : event.id)}
        empty={{ message: labels.noMatch }}
        footer={
          count || onLoadMore
            ? {
                text: count,
                action: onLoadMore
                  ? { label: labels.loadMore, disabled: loadingMore, onClick: onLoadMore }
                  : undefined,
              }
            : undefined
        }
      />
    </DataBlock>
  );
}
