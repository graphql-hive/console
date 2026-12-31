import type { ReactElement, ReactNode } from 'react';
import { Status, type StatusProps } from '@graphql-hive/honeycomb-primitives';
import { Block, type BlockProps } from '../block/block';
import { settingsBlockStyles as styles } from './settings-block.css';

export type SettingsBlockProps = Omit<BlockProps, 'children'> & {
  /** Where things stand, when there is something to say: "Connected", "Waiting for acceptance". */
  status?: { tone: NonNullable<StatusProps['tone']>; label: string };
  /** What the setting does and what follows from it, or why it can't be changed. */
  description?: ReactNode;
  /** `start` keeps each part as wide as it needs, for buttons and short fields. */
  align?: 'stretch' | 'start';
  /** Busy while what it shows loads. */
  busy?: boolean;
  /** The fields, rows and buttons under the description. */
  children?: ReactNode;
};

/** A block on a settings page: where things stand, a sentence on what it does, then its controls. */
export function SettingsBlock({
  status,
  description,
  align = 'stretch',
  busy,
  children,
  ...block
}: SettingsBlockProps): ReactElement {
  return (
    <Block {...block}>
      <div className={styles.content[align]} aria-busy={busy || undefined}>
        {status ? (
          <span className={styles.start}>
            <Status tone={status.tone}>{status.label}</Status>
          </span>
        ) : null}
        {description === undefined ? null : <p className={styles.text}>{description}</p>}
        {children}
      </div>
    </Block>
  );
}
