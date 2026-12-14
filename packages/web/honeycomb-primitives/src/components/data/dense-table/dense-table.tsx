import { useEffect, useRef, useState, type CSSProperties, type ReactElement } from 'react';
import { Tooltip } from '../../floating/tooltip/tooltip';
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
 * ellipsis when it does not fit, with all of it in a tip; `keyword` covers true, false and null.
 * `error` is plain text in the danger color, for a line of a log that failed; it wraps.
 */
export type DenseTableCell =
  | string
  | { kind: 'string' | 'number' | 'keyword' | 'error'; value: string };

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

const cellId = (row: string, column: string) => `${row}\u0000${column}`;

function DenseTableCellItem({
  id,
  cell,
  truncated,
}: {
  id: string;
  cell: DenseTableCell | undefined;
  truncated: boolean;
}): ReactElement {
  if (cell === undefined || typeof cell === 'string') {
    return (
      <div role="cell" className={denseTableStyles.text}>
        {cell}
      </div>
    );
  }
  if (cell.kind === 'error') {
    return (
      <div role="cell" className={denseTableStyles.error}>
        {cell.value}
      </div>
    );
  }
  const value = (
    <div role="cell" data-value={id} className={denseTableStyles.value[cell.kind]}>
      {cell.value}
    </div>
  );
  return truncated ? <Tooltip content={cell.value}>{value}</Tooltip> : value;
}

function DenseTableRowItem({
  row,
  columns,
  truncated,
}: {
  row: DenseTableRow;
  columns: readonly DenseTableColumn[];
  truncated: ReadonlySet<string>;
}): ReactElement {
  return (
    <div role="row" className={denseTableStyles.row}>
      {columns.map(column => {
        const id = cellId(row.key, column.key);
        return (
          <DenseTableCellItem
            key={column.key}
            id={id}
            cell={row.cells[column.key]}
            truncated={truncated.has(id)}
          />
        );
      })}
    </div>
  );
}

const sameSet = (a: ReadonlySet<string>, b: ReadonlySet<string>) =>
  a.size === b.size && [...a].every(id => b.has(id));

/**
 * A small read-only table of code: names beside their values, or a short log. Its rows are 31px
 * high and do nothing when clicked. For a table that sorts, selects, links or loads, use Table.
 */
export function DenseTable({ label, columns, rows }: DenseTableProps): ReactElement {
  const table = useRef<HTMLDivElement | null>(null);
  const [truncated, setTruncated] = useState<ReadonlySet<string>>(() => new Set());

  // A cut value gets a tip with all of it. Which values are cut changes with the table's width.
  useEffect(() => {
    const element = table.current;
    if (!element) {
      return;
    }
    const measure = () => {
      const cut = new Set<string>();
      for (const value of element.querySelectorAll<HTMLElement>('[data-value]')) {
        if (value.scrollWidth > value.clientWidth + 1) {
          cut.add(value.dataset.value ?? '');
        }
      }
      setTruncated(previous => (sameSet(previous, cut) ? previous : cut));
    };
    measure();
    const resizes = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(measure);
    resizes?.observe(element);
    return () => resizes?.disconnect();
  }, [columns, rows]);

  const template = {
    '--hc-dense-table-columns': columns.map(column => track(column.width)).join(' '),
  } as CSSProperties;

  return (
    <div
      ref={table}
      role="table"
      aria-label={label}
      className={denseTableStyles.table}
      style={template}
    >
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
          <DenseTableRowItem key={row.key} row={row} columns={columns} truncated={truncated} />
        ))}
      </div>
    </div>
  );
}
