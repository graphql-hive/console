import type { ReactElement, ReactNode } from 'react';
import { useRender } from '@base-ui/react/use-render';
import { Table, type TableColumn, type TableStatus } from '../../data/table/table';
import { MenuEmptyState } from '../../floating/menu/menu-panel';
import { EmptyState } from '../../layouts/empty-state/empty-state';
import { Block, type BlockProps } from '../block/block';
import { NoAccessBlock } from '../no-access-block/no-access-block';

export type ChannelRow = {
  id: string;
  /** "Failing for 26 hr", "Healthy", "Paused", "No recent calls". */
  status: TableStatus;
  name: string;
  /** "Webhook", "Slack", "Discord", "MS Teams". */
  type: string;
  /** An endpoint's host or a Slack channel. Never a full URL, which can be a secret. */
  sendsTo: string;
  /** "All projects", "graphql-hive", "graphql-hive, 1 more". */
  projects: string;
  /** "27 hr ago", "Never". */
  lastDelivered: string;
  /** Calls in the last 72 hours, and how many of them failed. */
  calls: string;
  failed: string;
  href: string;
  /** The router's link for the channel, such as TanStack's `<Link to="…" />`. */
  render?: useRender.RenderProp;
};

export type ChannelsBlockLabels = {
  /** The block's name: "Channels". */
  title: string;
  columns: {
    status: string;
    name: string;
    type: string;
    sendsTo: string;
    projects: string;
    lastDelivered: string;
    calls: string;
    failed: string;
  };
  empty: { title: string; body: ReactNode; action: string; docs: string };
  error: { title: string; body: ReactNode; retry: string };
  /** The permission that is missing, and who can add it. */
  noAccess: ReactNode;
};

export type ChannelsBlockProps = Pick<BlockProps, 'variant' | 'onVariantChange' | 'styleLabels'> & {
  /** `empty` has no channel yet and `no-access` is a role that may not see them. */
  state?: 'list' | 'empty' | 'loading' | 'error' | 'no-access';
  channels: readonly ChannelRow[];
  /** Where the docs on channels are, from the empty list. */
  docsHref: string;
  /** Starts a new channel, from the empty list. Leave it out for someone who can't create one. */
  onCreate?: () => void;
  onRetry: () => void;
  labels: ChannelsBlockLabels;
};

function columns(labels: ChannelsBlockLabels['columns']): TableColumn<ChannelRow>[] {
  return [
    { key: 'status', header: labels.status, width: 160, kind: 'status', status: row => row.status },
    { key: 'name', header: labels.name, width: 130, font: 'interface', value: row => row.name },
    {
      key: 'type',
      header: labels.type,
      width: 92,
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
      key: 'projects',
      header: labels.projects,
      width: 180,
      font: 'interface',
      tone: 'secondary',
      value: row => row.projects,
    },
    {
      key: 'lastDelivered',
      header: labels.lastDelivered,
      width: 116,
      font: 'interface',
      tone: 'secondary',
      value: row => row.lastDelivered,
    },
    {
      key: 'calls',
      header: labels.calls,
      width: 96,
      align: 'end',
      font: 'code',
      tone: 'secondary',
      value: row => row.calls,
    },
    {
      key: 'failed',
      header: labels.failed,
      width: 60,
      align: 'end',
      font: 'code',
      tone: 'secondary',
      value: row => row.failed,
    },
  ];
}

/**
 * Figma's Channels block: every notification channel the person may see, with its health and its
 * calls in the last 72 hours. A row goes to the channel.
 */
export function ChannelsBlock({
  state = 'list',
  channels,
  docsHref,
  onCreate,
  onRetry,
  labels,
  ...style
}: ChannelsBlockProps): ReactElement {
  if (state === 'empty') {
    return (
      <EmptyState
        size="page"
        title={labels.empty.title}
        action={onCreate ? { label: labels.empty.action, onClick: onCreate } : undefined}
        docsLink={{ label: labels.empty.docs, href: docsHref }}
      >
        {labels.empty.body}
      </EmptyState>
    );
  }
  if (state === 'error') {
    return (
      <MenuEmptyState
        icon="warning"
        title={labels.error.title}
        action={{ label: labels.error.retry, onClick: onRetry }}
      >
        {labels.error.body}
      </MenuEmptyState>
    );
  }
  if (state === 'no-access') {
    return <NoAccessBlock {...style} labels={{ title: labels.title, message: labels.noAccess }} />;
  }
  return (
    <Block variant="panel" {...style} label={labels.title} loading={state === 'loading'}>
      <Table
        label={labels.title}
        density="comfortable"
        columns={columns(labels.columns)}
        rows={channels}
        rowKey={row => row.id}
        rowHref={row => row.href}
        rowRender={row => row.render}
      />
    </Block>
  );
}
