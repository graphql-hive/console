import type { ReactElement } from 'react';
import { Status, type StatusProps } from '@graphql-hive/honeycomb-primitives';
import { Block, type BlockProps } from '../block/block';
import { historyStyles as styles } from './history.css';

export type FileChange = {
  /** The type or the schema coordinate that changed: "User", "User.avatarUrl". */
  coordinate: string;
  /** How severe the change is: "Safe", "Breaking". */
  status: { tone?: StatusProps['tone']; label: string };
};

export type FileChangesProps = Pick<BlockProps, 'variant' | 'onVariantChange' | 'styleLabels'> & {
  /** In the order they come in the file. */
  changes: readonly FileChange[];
  /** How many changes the file has, when that isn't the number of rows. */
  count?: number;
  labels: {
    /** The block's name: "Changes in this file". */
    title: string;
  };
};

function FileChangeItem({ change }: { change: FileChange }): ReactElement {
  return (
    <li className={styles.fileChange}>
      <span className={styles.coordinate}>{change.coordinate}</span>
      <Status tone={change.status.tone}>{change.status.label}</Status>
    </li>
  );
}

/** Figma's Changes in this file: what a schema diff changed, coordinate by coordinate, in a tray. */
export function FileChanges({
  changes,
  count = changes.length,
  labels,
  variant = 'tray',
  ...style
}: FileChangesProps): ReactElement {
  return (
    <Block {...style} variant={variant} label={labels.title} count={count}>
      <ul className={styles.fileChanges} aria-label={labels.title}>
        {changes.map(change => (
          <FileChangeItem key={change.coordinate} change={change} />
        ))}
      </ul>
    </Block>
  );
}
