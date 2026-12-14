import type { ReactElement, ReactNode } from 'react';
import { Card, rowElement, type LinkAction } from '@graphql-hive/honeycomb-primitives';
import {
  ActivityEntryContent,
  type ActivityEntry,
  type ActivityGroup,
} from '../../navigation/activity-panel/activity-panel';
import { ActionList, type ActionEntry } from '../action-list/action-list';
import { BlockMessage } from '../block-message/block-message';
import { Block } from '../block/block';
import { BlockSkeleton } from '../block/block-skeleton';
import { activityFeedStyles as styles } from './activity-feed.css';

export type ActivityFeedLabels = {
  /** The head of what needs the person: "Needs attention". */
  needsAttention: string;
  /** In place of the rows when nothing needs the person. */
  nothingNeedsAttention: ReactNode;
  /** In place of the days when nothing has happened yet. */
  nothingYet: ReactNode;
  /** What `error` says. */
  error: ReactNode;
  retry: string;
};

export type ActivityFeedProps = {
  /** `empty` is an organization nothing has happened in yet. */
  state?: 'populated' | 'loading' | 'empty' | 'error';
  /**
   * What needs the person, most urgent first. Leave it out to drop the block, as a filter for one
   * kind of entry does; pass none for the block's own message.
   */
  attention?: readonly ActionEntry[];
  /** The log, newest first, one group per day. A day with no entries is left out. */
  groups: readonly ActivityGroup[];
  /** In place of the days when the kind the page is filtered to is turned off. */
  off?: { message: ReactNode; action: LinkAction };
  /** Asks for the log again, from the `error` state. */
  onRetry?: () => void;
  labels: ActivityFeedLabels;
};

function ActivityFeedItem(entry: ActivityEntry): ReactElement {
  return (
    <li className={styles.item}>
      {rowElement(
        entry,
        undefined,
        { className: styles.row, ...(entry.unseen ? { 'data-unseen': '' } : {}) },
        <ActivityEntryContent entry={entry} />,
      )}
    </li>
  );
}

/** The Activity page's log: what needs the person, then what happened, a block per day. */
export function ActivityFeed({
  state = 'populated',
  attention,
  groups,
  off,
  onRetry,
  labels,
}: ActivityFeedProps): ReactElement {
  if (state === 'error') {
    // Figma draws no couldn't-load state for the page: a stand-in.
    return (
      <BlockMessage
        kind="error"
        action={onRetry ? { label: labels.retry, onClick: onRetry } : undefined}
      >
        {labels.error}
      </BlockMessage>
    );
  }
  if (state === 'empty') {
    return <BlockMessage>{labels.nothingYet}</BlockMessage>;
  }
  const loading = state === 'loading';
  const days = groups.filter(group => group.entries.length > 0);

  return (
    <div className={styles.root}>
      {attention || loading ? (
        <Block variant="tray" label={labels.needsAttention} loading={loading}>
          {attention && attention.length > 0 ? (
            <ActionList items={attention} />
          ) : (
            <BlockMessage>{labels.nothingNeedsAttention}</BlockMessage>
          )}
        </Block>
      ) : null}
      {loading ? (
        <Card variant="open">
          <BlockSkeleton kind="rows" />
        </Card>
      ) : off ? (
        <Card variant="open">
          <BlockMessage action={off.action}>{off.message}</BlockMessage>
        </Card>
      ) : (
        days.map(day => (
          <Block key={day.label} variant="open" label={day.label}>
            <ul className={styles.list}>
              {day.entries.map(entry => (
                <ActivityFeedItem key={entry.id} {...entry} />
              ))}
            </ul>
          </Block>
        ))
      )}
    </div>
  );
}
