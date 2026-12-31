import type { ReactNode } from 'react';
import {
  DenseTable,
  type DenseTableColumn,
  type DenseTableRow,
} from '@graphql-hive/honeycomb-primitives';
import { tableSectionStyles as styles } from './table-section.css';

// A table this long draws only the rows on screen, and gives the view its Find bar.
export const LONG_TABLE = 20;

export type TableSectionProps = {
  title: ReactNode;
  /** Beside the title: a count, or how the run went. */
  detail: ReactNode;
  /** Names the table for assistive technology. */
  label: string;
  columns: readonly DenseTableColumn[];
  rows: readonly DenseTableRow[];
  /** How many rows there are before a search, which decides whether the table is windowed. */
  total?: number;
  /** Under the table: a no-match line or the section's actions. */
  children?: ReactNode;
};

/** One titled table in the response: a head with the title and a detail, then the rows. */
export const TableSection = ({
  title,
  detail,
  label,
  columns,
  rows,
  total = rows.length,
  children,
}: TableSectionProps) => (
  <section>
    <div className={styles.head}>
      <div className={styles.title}>{title}</div>
      <div className={styles.detail}>{detail}</div>
    </div>
    <DenseTable label={label} columns={columns} rows={rows} windowed={total > LONG_TABLE} />
    {children}
  </section>
);
