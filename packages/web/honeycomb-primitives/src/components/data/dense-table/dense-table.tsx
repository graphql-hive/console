import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type CSSProperties,
  type ReactElement,
  type RefObject,
} from 'react';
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
  /**
   * For a long table: only the rows on screen are drawn, inside whatever scrolls the table. Every
   * row is then one line high, so text that would wrap is cut, with all of it in a tip.
   */
  windowed?: boolean;
};

const ROW_REM = 1.9375;
const OVERSCAN = 12;
// Drawn before anything is measured, and where nothing can be, such as a test.
const FIRST_ROWS = 40;

const scrollerOf = (element: HTMLElement): HTMLElement | null => {
  for (let parent = element.parentElement; parent; parent = parent.parentElement) {
    const { overflowY } = getComputedStyle(parent);
    if (overflowY === 'auto' || overflowY === 'scroll') {
      return parent;
    }
  }
  return null;
};

// The rows a scroller shows of a body of equal rows, with some to spare on each side.
function useWindow(body: RefObject<HTMLDivElement | null>, count: number, on: boolean) {
  const [range, setRange] = useState({ from: 0, to: FIRST_ROWS, rowPx: ROW_REM * 16 });

  useEffect(() => {
    const element = body.current;
    const scroller = on && element ? scrollerOf(element) : null;
    if (!element || !scroller) {
      return;
    }
    // The row height follows the root font size, which a scroll cannot change: it is read here
    // and when the scroller resizes, not on every scroll event.
    let rowPx = 0;
    const readRow = () => {
      rowPx = ROW_REM * parseFloat(getComputedStyle(document.documentElement).fontSize);
    };
    const measure = () => {
      const above = scroller.getBoundingClientRect().top - element.getBoundingClientRect().top;
      const from = Math.max(0, Math.floor(above / rowPx) - OVERSCAN);
      const to = Math.ceil((above + scroller.clientHeight) / rowPx) + OVERSCAN;
      setRange(previous =>
        previous.from === from && previous.to === to && previous.rowPx === rowPx
          ? previous
          : { from, to, rowPx },
      );
    };
    const resized = () => {
      readRow();
      measure();
    };
    resized();
    scroller.addEventListener('scroll', measure, { passive: true });
    const resizes = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(resized);
    resizes?.observe(scroller);
    return () => {
      scroller.removeEventListener('scroll', measure);
      resizes?.disconnect();
    };
    // Set up once: the range does not depend on how many rows there are, so a row arriving, as
    // in a stream, does not take the listeners down and put them back.
  }, [body, on]);

  if (!on) {
    return { from: 0, to: count, before: 0, after: 0 };
  }
  const from = Math.min(range.from, Math.max(0, count - 1));
  const to = Math.min(count, Math.max(range.to, from + 1));
  return { from, to, before: from * range.rowPx, after: (count - to) * range.rowPx };
}

const track = (width: DenseTableColumn['width']): string =>
  width === undefined ? 'minmax(0, 1fr)' : `${width / 16}rem`;

const cellId = (row: string, column: string) => `${row}\u0000${column}`;

function DenseTableCellItem({
  id,
  cell,
  truncated,
  oneLine,
}: {
  id: string;
  cell: DenseTableCell | undefined;
  truncated: boolean;
  oneLine: boolean;
}): ReactElement {
  // Text wraps, so it is only ever cut on the one line of a windowed table, where it gets the tip.
  if (cell === undefined || typeof cell === 'string' || cell.kind === 'error') {
    const text = typeof cell === 'object' ? cell.value : cell;
    const failed = typeof cell === 'object';
    if (!oneLine) {
      return (
        <div role="cell" className={failed ? denseTableStyles.error : denseTableStyles.text}>
          {text}
        </div>
      );
    }
    const line = (
      <div
        role="cell"
        data-value={id}
        className={failed ? denseTableStyles.errorOneLine : denseTableStyles.textOneLine}
      >
        {text}
      </div>
    );
    return truncated && text ? <Tooltip content={text}>{line}</Tooltip> : line;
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
  index,
  columns,
  truncated,
  oneLine,
}: {
  row: DenseTableRow;
  /** The row's place among all the rows, set when only some are drawn. */
  index?: number;
  columns: readonly DenseTableColumn[];
  truncated: ReadonlySet<string>;
  oneLine: boolean;
}): ReactElement {
  return (
    <div
      role="row"
      aria-rowindex={index}
      className={oneLine ? denseTableStyles.rowOneLine : denseTableStyles.row}
    >
      {columns.map(column => {
        const id = cellId(row.key, column.key);
        return (
          <DenseTableCellItem
            key={column.key}
            id={id}
            cell={row.cells[column.key]}
            truncated={truncated.has(id)}
            oneLine={oneLine}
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
export function DenseTable({
  label,
  columns,
  rows,
  windowed = false,
}: DenseTableProps): ReactElement {
  const table = useRef<HTMLDivElement | null>(null);
  const body = useRef<HTMLDivElement | null>(null);
  const shown = useWindow(body, rows.length, windowed);
  const [truncated, setTruncated] = useState<ReadonlySet<string>>(() => new Set());

  // A cut value gets a tip with all of it. Which values are cut changes with the table's width
  // and with the values drawn.
  const measure = useCallback(() => {
    const element = table.current;
    if (!element) {
      return;
    }
    const cut = new Set<string>();
    for (const value of element.querySelectorAll<HTMLElement>('[data-value]')) {
      if (value.scrollWidth > value.clientWidth + 1) {
        cut.add(value.dataset.value ?? '');
      }
    }
    setTruncated(previous => (sameSet(previous, cut) ? previous : cut));
  }, []);
  // One observer for the table's life.
  useEffect(() => {
    const element = table.current;
    if (!element || typeof ResizeObserver === 'undefined') {
      return;
    }
    const resizes = new ResizeObserver(measure);
    resizes.observe(element);
    return () => resizes.disconnect();
  }, [measure]);
  useEffect(measure, [measure, columns, rows, shown.from, shown.to]);

  const template = {
    '--hc-dense-table-columns': columns.map(column => track(column.width)).join(' '),
  } as CSSProperties;

  return (
    <div
      ref={table}
      role="table"
      aria-label={label}
      aria-rowcount={windowed ? rows.length + 1 : undefined}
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
      <div ref={body} role="rowgroup" className={denseTableStyles.group}>
        {shown.before > 0 ? <div role="presentation" style={{ height: shown.before }} /> : null}
        {rows.slice(shown.from, shown.to).map((row, at) => (
          <DenseTableRowItem
            key={row.key}
            row={row}
            // Counted from 1, after the header row.
            index={windowed ? shown.from + at + 2 : undefined}
            columns={columns}
            truncated={truncated}
            oneLine={windowed}
          />
        ))}
        {shown.after > 0 ? <div role="presentation" style={{ height: shown.after }} /> : null}
      </div>
    </div>
  );
}
