import type { ReactElement, ReactNode } from 'react';
import { Button, Status, type ButtonAction } from '@graphql-hive/honeycomb-primitives';
import { Block, type BlockProps } from '../block/block';
import { notificationsStyles as styles } from './notifications.css';

export type SlackConnectionProps = Pick<
  BlockProps,
  'variant' | 'onVariantChange' | 'styleLabels'
> & {
  connected: boolean;
  /** What the connection is for, or what connecting gets you. */
  description: ReactNode;
  /** Disconnect, or Connect Slack. */
  action: ButtonAction;
  labels: {
    /** The block's name: "Slack". */
    title: string;
    /** "Connected", "Not connected". */
    status: string;
  };
};

/**
 * Figma's SlackConnection, in its Slack tray under the channel list: whether the organization is
 * connected to Slack, and the way to change that. Leave it out for someone who can't.
 */
export function SlackConnection({
  connected,
  description,
  action: { label, variant: actionVariant = 'secondary', ...action },
  labels,
  variant = 'tray',
  ...style
}: SlackConnectionProps): ReactElement {
  return (
    <Block {...style} variant={variant} label={labels.title}>
      <div className={styles.slack}>
        <div className={styles.slackText}>
          <Status tone={connected ? 'success' : 'neutral'}>{labels.status}</Status>
          <p className={styles.slackDescription}>{description}</p>
        </div>
        <Button size="sm" variant={actionVariant} {...action}>
          {label}
        </Button>
      </div>
    </Block>
  );
}
