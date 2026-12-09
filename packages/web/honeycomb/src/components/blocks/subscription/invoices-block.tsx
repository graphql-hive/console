import type { ReactElement, ReactNode } from 'react';
import { Link, type ButtonAction, type StatusProps } from '@graphql-hive/honeycomb-primitives';
import { Table, type TableColumn } from '../../data/table/table';
import { BlockMessage } from '../block-message/block-message';
import {
  DataBlock,
  type DataBlockLabels,
  type DataBlockOptions,
  type DataBlockState,
} from '../block/data-block';

export type InvoiceRow = {
  id: string;
  /** The day it was issued: "1 Nov 2026". */
  date: string;
  /** What it covers: "1 to 31 Oct 2026". */
  period: string;
  amount: string;
  status: { tone: StatusProps['tone']; label: string };
  /** Where the PDF is. It opens in a new tab. */
  href: string;
};

export type InvoicesBlockLabels = DataBlockLabels & {
  /** The block's name: "Invoices". */
  title: string;
  columns: { date: string; period: string; amount: string; status: string };
  /** The link at the end of a row: "PDF". */
  download: string;
  /** What that link is for one invoice, for assistive technology: "Invoice of 1 Nov 2026, PDF". */
  downloadFor: (invoice: InvoiceRow) => string;
};

export type InvoicesBlockProps = DataBlockOptions & {
  state?: DataBlockState;
  invoices: readonly InvoiceRow[];
  /** How many there are in all, when only some are listed. The head counts these. */
  count?: number;
  /** Why there are none: a trial that hasn't ended, or a plan that is never invoiced. */
  empty?: ReactNode;
  /** The count and the way to more, under the last invoice. */
  footer?: { text: ReactNode; action?: ButtonAction };
  labels: InvoicesBlockLabels;
};

const columns = (labels: InvoicesBlockLabels): TableColumn<InvoiceRow>[] => [
  {
    key: 'date',
    header: labels.columns.date,
    width: 140,
    font: 'interface',
    value: row => row.date,
  },
  {
    key: 'period',
    header: labels.columns.period,
    width: 212,
    font: 'interface',
    tone: 'secondary',
    value: row => row.period,
  },
  {
    key: 'amount',
    header: labels.columns.amount,
    width: 110,
    align: 'end',
    font: 'interface',
    value: row => row.amount,
  },
  { key: 'status', header: labels.columns.status, kind: 'status', status: row => row.status },
  {
    key: 'download',
    header: '',
    width: 60,
    align: 'end',
    kind: 'custom',
    render: row => (
      <Link
        kind="external"
        href={row.href}
        target="_blank"
        rel="noreferrer"
        aria-label={labels.downloadFor(row)}
      >
        {labels.download}
      </Link>
    ),
  },
];

/**
 * Figma's Invoices block: the invoices of a paid plan, newest first, each with its PDF. A plan
 * with none says why in a sentence.
 */
export function InvoicesBlock({
  state = 'populated',
  invoices,
  count = invoices.length,
  empty,
  footer,
  labels,
  variant = 'open',
  ...options
}: InvoicesBlockProps): ReactElement {
  const none = invoices.length === 0;
  return (
    <DataBlock
      {...options}
      variant={variant}
      label={labels.title}
      count={state === 'populated' && !none ? count : undefined}
      state={state}
      labels={labels}
      skeleton="rows"
      message={none && empty ? <BlockMessage kind="empty">{empty}</BlockMessage> : undefined}
    >
      <Table
        label={labels.title}
        density="compact"
        columns={columns(labels)}
        rows={invoices}
        rowKey={row => row.id}
        footer={footer}
      />
    </DataBlock>
  );
}
