import type { ReactElement, ReactNode } from 'react';
import { useRender } from '@base-ui/react/use-render';
import { Banner } from '@graphql-hive/honeycomb-primitives';
import { Table, type TableColumn, type TableStatus } from '../../data/table/table';

export type SchemaNotificationRow = {
  id: string;
  /** "Failing for 26 hr", "Healthy". */
  status: TableStatus;
  name: string;
  /** "Webhook", "Slack", "Discord", "MS Teams". */
  type: string;
  /** An endpoint's host or a Slack channel. Never a full URL, which can be a secret. */
  sendsTo: string;
  /** "27 hr ago", "Never". */
  lastDelivered: string;
  /** The channel's own page. Without it the row is plain. */
  href?: string;
  /** The router's link for the channel, such as TanStack's `<Link to="…" />`. */
  render?: useRender.RenderProp;
};

export type SchemaNotificationsLabels = {
  /** Names the table for assistive technology: "Schema notifications". */
  title: string;
  columns: { status: string; name: string; type: string; sendsTo: string; lastDelivered: string };
  /** Under the headings when no channel is chosen. */
  empty: ReactNode;
  /** What went wrong and what it didn't touch. */
  error: ReactNode;
  retry: string;
};

export type SchemaNotificationsProps = {
  state?: 'list' | 'loading' | 'error';
  /** The channels that hear about this target's schema changes. */
  channels: readonly SchemaNotificationRow[];
  onRetry: () => void;
  labels: SchemaNotificationsLabels;
};

function columns(
  labels: SchemaNotificationsLabels['columns'],
): TableColumn<SchemaNotificationRow>[] {
  return [
    { key: 'status', header: labels.status, width: 180, kind: 'status', status: row => row.status },
    { key: 'name', header: labels.name, width: 220, font: 'interface', value: row => row.name },
    {
      key: 'type',
      header: labels.type,
      width: 140,
      font: 'interface',
      tone: 'secondary',
      value: row => row.type,
    },
    {
      key: 'sendsTo',
      header: labels.sendsTo,
      font: 'code',
      tone: 'secondary',
      value: row => row.sendsTo,
    },
    {
      key: 'lastDelivered',
      header: labels.lastDelivered,
      width: 140,
      font: 'interface',
      tone: 'secondary',
      value: row => row.lastDelivered,
    },
  ];
}

/**
 * Figma's Schema notifications table: the channels that get a message when a publish changes a
 * target's schema. A failed load takes the table's place with a Banner.
 */
export function SchemaNotifications({
  state = 'list',
  channels,
  onRetry,
  labels,
}: SchemaNotificationsProps): ReactElement {
  if (state === 'error') {
    return (
      <Banner tone="danger" action={{ label: labels.retry, onClick: onRetry }}>
        {labels.error}
      </Banner>
    );
  }
  return (
    <Table
      label={labels.title}
      density="comfortable"
      columns={columns(labels.columns)}
      rows={state === 'loading' ? [] : channels}
      rowKey={row => row.id}
      rowHref={row => row.href}
      rowRender={row => row.render}
      loading={state === 'loading' ? 3 : undefined}
      empty={{ message: labels.empty }}
    />
  );
}
