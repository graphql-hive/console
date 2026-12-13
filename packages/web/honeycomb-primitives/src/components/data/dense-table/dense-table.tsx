import type { CSSProperties, ReactElement } from 'react';
import { denseTableStyles } from './dense-table.css';

export type DenseTableColumn = {
  /** Names the column in each row's `cells`, and must be unique in the table. */
  key: string;
  header: string;
  /** In px. Without it the column shares what is left. */
  width?: number;
};

/**
 * Plain text wraps. A JSON value is drawn in the syntax color of its `kind` and is cut with an
 * ellipsis when it does not fit; `keyword` covers true, false and null.
 */
export type DenseTableCell = string | { kind: 'string' | 'number' | 'keyword'; value: string };

export type DenseTableRow = {
  /** Must be unique in the table. */
  key: string;
  /** One cell per column, by the column's `key`. A column the row leaves out is an empty cell. */
  cells: Readonly<Record<string, DenseTableCell>>;
};

export type DenseTableProps = {
  /** Names the table for assistive technology. */
  label: string;
  columns: readonly DenseTableColumn[];
  rows: readonly DenseTableRow[];
};

const track = (width: DenseTableColumn['width']): string =>
  width === undefined ? 'minmax(0, 1fr)' : `${width / 16}rem`;

function DenseTableCellItem({ cell }: { cell: DenseTableCell | undefined }): ReactElement {
  if (cell === undefined || typeof cell === 'string') {
    return (
      <div role="cell" className={denseTableStyles.text}>
        {cell}
      </div>
    );
  }
  return (
    <div role="cell" className={denseTableStyles.value[cell.kind]}>
      {cell.value}
    </div>
  );
}

function DenseTableRowItem({
  row,
  columns,
}: {
  row: DenseTableRow;
  columns: readonly DenseTableColumn[];
}): ReactElement {
  return (
    <div role="row" className={denseTableStyles.row}>
      {columns.map(column => (
        <DenseTableCellItem key={column.key} cell={row.cells[column.key]} />
      ))}
    </div>
  );
}

/**
 * A small read-only table of code: names beside their values, or a short log. Its rows are 31px
 * high and do nothing when clicked. For a table that sorts, selects, links or loads, use Table.
 */
export function DenseTable({ label, columns, rows }: DenseTableProps): ReactElement {
  const template = {
    '--hc-dense-table-columns': columns.map(column => track(column.width)).join(' '),
  } as CSSProperties;

  return (
    <div role="table" aria-label={label} className={denseTableStyles.table} style={template}>
      <div role="rowgroup" className={denseTableStyles.group}>
        <div role="row" className={denseTableStyles.headerRow}>
          {columns.map(column => (
            <div key={column.key} role="columnheader" className={denseTableStyles.header}>
              {column.header}
            </div>
          ))}
        </div>
      </div>
      <div role="rowgroup" className={denseTableStyles.group}>
        {rows.map(row => (
          <DenseTableRowItem key={row.key} row={row} columns={columns} />
        ))}
      </div>
    </div>
  );
}
