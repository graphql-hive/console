import type { ReactElement, ReactNode } from 'react';
import { Button } from '@graphql-hive/honeycomb-primitives';
import { ChannelTest, type ChannelTestProps } from '../../forms/channel-form/channel-test';
import { ManageBlock, type ManageBlockProps } from '../manage-block/manage-block';

export type ChannelManageProps = Omit<ManageBlockProps, 'label' | 'toggle' | 'children'> & {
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

/** Figma's ChannelManage: a ManageBlock that pauses a channel, sends it a test and deletes it. */
export function ChannelManage({
  sending,
  onSendingChange,
  description,
  test,
  onDelete,
  labels,
  ...style
}: ChannelManageProps): ReactElement {
  return (
    <ManageBlock
      {...style}
      label={labels.title}
      toggle={{
        label: labels.sending,
        description,
        checked: sending,
        onCheckedChange: onSendingChange,
      }}
    >
      <ChannelTest {...test} labels={{ test: labels.test, sending: labels.testing }} />
      <Button size="sm" variant="danger" onClick={onDelete}>
        {labels.delete}
      </Button>
    </ManageBlock>
  );
}
