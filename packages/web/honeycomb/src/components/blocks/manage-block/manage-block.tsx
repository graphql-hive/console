import type { ReactElement, ReactNode } from 'react';
import { SettingRow, Stack } from '@graphql-hive/honeycomb-primitives';
import { Block, type BlockProps } from '../block/block';
import { manageBlockStyles as styles } from './manage-block.css';

export type ManageBlockProps = Pick<BlockProps, 'variant' | 'onVariantChange' | 'styleLabels'> & {
  /** The block's name: "Manage". */
  label: string;
  /** The switch that pauses the thing the page is about. */
  toggle: {
    /** "Checking" or "Sending". */
    label: string;
    /** What the switch does now: how to pause, or that it is off. */
    description: ReactNode;
    checked: boolean;
    onCheckedChange: (checked: boolean) => void;
  };
  /** Buttons under the switch, such as a test and Delete. */
  children?: ReactNode;
};

/**
 * Figma's Manage tray beside an alert or a channel: a switch that pauses it, and what else can be
 * done to it. Leave the block out for someone who can't change it.
 */
export function ManageBlock({
  label,
  toggle,
  children,
  variant = 'tray',
  ...style
}: ManageBlockProps): ReactElement {
  return (
    <Block {...style} variant={variant} label={label}>
      <Stack gap={2.5} align="start">
        <div className={styles.toggle}>
          <SettingRow
            title={toggle.label}
            description={toggle.description}
            checked={toggle.checked}
            onCheckedChange={toggle.onCheckedChange}
          />
        </div>
        {children}
      </Stack>
    </Block>
  );
}
