import type { ReactElement, ReactNode } from 'react';
import { SettingRow } from '@graphql-hive/honeycomb-primitives';
import { Block, type BlockProps } from '../block/block';

export type AlertManageProps = Pick<BlockProps, 'variant' | 'onVariantChange' | 'styleLabels'> & {
  /** Whether Hive checks the alert. Off is paused: it isn't checked and sends nothing. */
  checking: boolean;
  onCheckingChange: (checking: boolean) => void;
  /** What the switch does now: how to pause, or that it is off. */
  description: ReactNode;
  labels: {
    /** The block's name: "Manage". */
    title: string;
    /** Names the switch: "Checking". */
    checking: string;
  };
};

/**
 * Figma's Block / Manage on an alert's page: pause the alert. Delete is in the page's toolbar. Leave the block out
 * for someone who can't change alerts.
 */
export function AlertManage({
  checking,
  onCheckingChange,
  description,
  labels,
  variant = 'tray',
  ...style
}: AlertManageProps): ReactElement {
  return (
    <Block {...style} variant={variant} label={labels.title}>
      <SettingRow
        title={labels.checking}
        description={description}
        checked={checking}
        onCheckedChange={onCheckingChange}
      />
    </Block>
  );
}
