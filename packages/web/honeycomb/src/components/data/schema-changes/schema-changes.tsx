import type { ReactElement, ReactNode } from 'react';
import { CodeLabel, Icon } from '@graphql-hive/honeycomb-primitives';
import { schemaChangesStyles as styles } from './schema-changes.css';

export type SchemaChange = {
  /** The schema coordinate that changed: "Query.users(first:)". */
  coordinate: string;
  /** What happened to it: "Argument added". */
  change: ReactNode;
  /** How much the coordinate is used, at the row's end: "44.8K requests", "no usage". */
  usage?: string;
};

export type SchemaChangesProps = {
  /** Names the list for assistive technology: "public-api changes". */
  label: string;
  changes: readonly SchemaChange[];
};

function SchemaChangeItem({ change }: { change: SchemaChange }): ReactElement {
  return (
    <li className={styles.row}>
      <Icon name="caret-right" />
      <span className={styles.coordinate}>{change.coordinate}</span>
      <span className={styles.change}>{change.change}</span>
      {change.usage ? <CodeLabel>{change.usage}</CodeLabel> : null}
    </li>
  );
}

/**
 * Figma's SchemaChangeRow, collapsed: the coordinates a schema change touched, one a row. The open
 * row, with what the change breaks, comes with Checks.
 */
export function SchemaChanges({ label, changes }: SchemaChangesProps): ReactElement {
  return (
    <ul className={styles.list} aria-label={label}>
      {changes.map(change => (
        <SchemaChangeItem key={change.coordinate} change={change} />
      ))}
    </ul>
  );
}
