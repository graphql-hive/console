import type { ReactElement, ReactNode } from 'react';
import { Button, SettingRow } from '@graphql-hive/honeycomb-primitives';
import { ChannelTest, type ChannelTestProps } from '../../forms/channel-form/channel-test';
import { Block, type BlockProps } from '../block/block';
import { notificationsStyles as styles } from './notifications.css';

export type ChannelManageProps = Pick<BlockProps, 'variant' | 'onVariantChange' | 'styleLabels'> & {
  /** Whether Hive sends to the channel. Off is paused, by someone or by Hive after 48 hours. */
  sending: boolean;
  onSendingChange: (sending: boolean) => void;
  /** What the switch does now: how to pause, or since when it is off. */
  description: ReactNode;
  test: Omit<ChannelTestProps, 'labels'>;
  onDelete: () => void;
  labels: {
    /** The block's name: "Manage". */
    title: string;
    /** Names the switch: "Sending". */
    sending: string;
    /** "Send a test". */
    test: string;
    /** The button while the test is on its way: "Sending…" */
    testing: string;
    delete: string;
  };
};

/**
 * Figma's ChannelManage, in its Manage tray: pause a channel, send it a test and delete it. Leave
 * the block out for someone who can't change the channel.
 */
export function ChannelManage({
  sending,
  onSendingChange,
  description,
  test,
  onDelete,
  labels,
  variant = 'tray',
  ...style
}: ChannelManageProps): ReactElement {
  return (
    <Block {...style} variant={variant} label={labels.title}>
      <div className={styles.manage}>
        <div className={styles.sending}>
          <SettingRow
            title={labels.sending}
            description={description}
            checked={sending}
            onCheckedChange={onSendingChange}
          />
        </div>
        <ChannelTest {...test} labels={{ test: labels.test, sending: labels.testing }} />
        <Button size="sm" variant="danger" onClick={onDelete}>
          {labels.delete}
        </Button>
      </div>
    </Block>
  );
}
