import type { ReactElement, ReactNode } from 'react';
import { Button, SettingRow } from '@graphql-hive/honeycomb-primitives';
import { Block, type BlockProps } from '../block/block';
import { metricAlertsStyles as styles } from './metric-alerts.css';

export type AlertManageProps = Pick<BlockProps, 'variant' | 'onVariantChange' | 'styleLabels'> & {
  /** Whether Hive checks the alert. Off is paused: it isn't checked and sends nothing. */
  checking: boolean;
  onCheckingChange: (checking: boolean) => void;
  /** What the switch does now: how to pause, or that it is off. */
  description: ReactNode;
  onDelete: () => void;
  labels: {
    /** The block's name: "Manage". */
    title: string;
    /** Names the switch: "Checking". */
    checking: string;
    delete: string;
  };
};

/**
 * Figma's Block / Manage on an alert's page: pause the alert and delete it. Leave the block out
 * for someone who can't change alerts.
 */
export function AlertManage({
  checking,
  onCheckingChange,
  description,
  onDelete,
  labels,
  variant = 'tray',
  ...style
}: AlertManageProps): ReactElement {
  return (
    <Block {...style} variant={variant} label={labels.title}>
      <div className={styles.list}>
        <div className={styles.stretch}>
          <SettingRow
            title={labels.checking}
            description={description}
            checked={checking}
            onCheckedChange={onCheckingChange}
          />
        </div>
        <Button size="sm" variant="danger" onClick={onDelete}>
          {labels.delete}
        </Button>
      </div>
    </Block>
  );
}
