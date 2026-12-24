import type { ReactElement } from 'react';
import { Table, type TableColumn } from '../../data/table/table';
import { subscriptionStyles as styles } from './subscription.css';

export type PriceRow = {
  id: string;
  /** What is paid for: "Operations". */
  feature: string;
  /** How much of it: "10M". Left out, the cell holds `labels.none`. */
  units?: string;
  /** "$10.00 per 1M". */
  unitPrice?: string;
  total: string;
};

export type PriceTableLabels = {
  /** Names the table for assistive technology: "What you pay". */
  table: string;
  feature: string;
  units: string;
  unitPrice: string;
  total: string;
  /** A cell with nothing in it: "—". */
  none: string;
};

export type PriceTableProps = {
  rows: readonly PriceRow[];
  /** The last line: "Total a month" and what it comes to. */
  total: { label: string; value: string };
  labels: PriceTableLabels;
};

const columns = (labels: PriceTableLabels): TableColumn<PriceRow>[] => [
  { key: 'feature', header: labels.feature, font: 'interface', value: row => row.feature },
  {
    key: 'units',
    header: labels.units,
    align: 'end',
    width: 120,
    font: 'interface',
    value: row => row.units ?? labels.none,
  },
  {
    key: 'unitPrice',
    header: labels.unitPrice,
    align: 'end',
    width: 140,
    font: 'interface',
    value: row => row.unitPrice ?? labels.none,
  },
  {
    key: 'total',
    header: labels.total,
    align: 'end',
    width: 120,
    font: 'interface',
    value: row => row.total,
  },
];

/**
 * Figma's Price table: what a plan costs, line by line, and what it adds up to. The Subscription
 * page's What you pay and the Summary in Manage subscription are this table.
 */
export function PriceTable({ rows, total, labels }: PriceTableProps): ReactElement {
  return (
    <Table
      label={labels.table}
      density="compact"
      columns={columns(labels)}
      rows={rows}
      rowKey={row => row.id}
      footer={{
        text: (
          <span className={styles.total}>
            <span>{total.label}</span>
            <span className={styles.totalValue}>{total.value}</span>
          </span>
        ),
      }}
    />
  );
}
