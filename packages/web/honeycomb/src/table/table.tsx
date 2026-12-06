import { useRef, type CSSProperties, type ReactElement, type ReactNode } from 'react';
import { useVirtualizer } from '@tanstack/react-virtual';
import { BlockMessage, type BlockMessageProps } from '../block-message/block-message';
import { Button, type ButtonAction } from '../button/button';
import { Icon } from '../icon/icon';
import { Status, type StatusProps } from '../status/status';
import { tableStyles } from './table.css';

export type TableDensity = 'compact' | 'comfortable';

export type TableSort = { key: string; direction: 'asc' | 'desc' };

export type TableTextTone = 'primary' | 'secondary' | 'tertiary' | 'danger';

export type TableStatus = { tone?: StatusProps['tone']; label: ReactNode };

type ColumnBase = {
  /** Names the column in `sort`, and must be unique in the table. */
  key: string;
  header: string;
  /** `end` for numbers. */
  align?: 'start' | 'end';
  /** In px, or any grid track such as `minmax(12rem, 2fr)`. Without it the column shares what is left. */
  width?: number | string;
  /** Makes the heading a button that asks for a sort through `onSortChange`. */
  sortable?: boolean;
};

export type TableColumn<Row> = ColumnBase &
  (
    | {
        /** One value. It truncates. */
        kind?: 'text';
        value: (row: Row) => ReactNode;
        /** `code` for numbers and names from the schema, `interface` for a kind, a rate or a count. */
        font?: 'code' | 'interface';
        /** `tertiary` for unused or missing, `danger` for a figure worth noticing. */
        tone?: TableTextTone | ((row: Row) => TableTextTone);
      }
    | {
        /** A Status: a dot and a word. Return nothing for an empty cell. */
        kind: 'status';
        status: (row: Row) => TableStatus | undefined;
      }
    | {
        /** Anything that has no kind of its own, such as an icon with text or a link. */
        kind: 'custom';
        render: (row: Row) => ReactNode;
      }
  );

export type TableProps<Row> = {
  /** Names the table for assistive technology. */
  label: string;
  columns: readonly TableColumn<Row>[];
  rows: readonly Row[];
  rowKey: (row: Row) => string;
  /** `compact` for dense tables of code, `comfortable` for wide tables. */
  density?: TableDensity;
  /** The column the rows are sorted by. The host does the sorting. */
  sort?: TableSort;
  onSortChange?: (sort: TableSort) => void;
  /** Shown under the headings when there are no rows. */
  empty?: { message: ReactNode; action?: BlockMessageProps['action'] };
  /** The last row: a count on the left, one action on the right. */
  footer?: { text?: ReactNode; action?: ButtonAction };
  /**
   * For long lists: the table scrolls inside `height` px, the headings stay in view and only the
   * rows on screen are drawn.
   */
  virtualized?: { height: number };
};

const track = (width: TableColumn<unknown>['width']): string =>
  width === undefined ? 'minmax(0, 1fr)' : typeof width === 'number' ? `${width / 16}rem` : width;

function Cell<Row>({
  column,
  row,
  density,
}: {
  column: TableColumn<Row>;
  row: Row;
  density: TableDensity;
}): ReactElement {
  const align = column.align ?? 'start';

  if (column.kind === 'status') {
    const status = column.status(row);
    return (
      <div role="cell" className={`${tableStyles.cell[align]} ${tableStyles.bodyCell}`}>
        {status ? <Status tone={status.tone}>{status.label}</Status> : null}
      </div>
    );
  }

  if (column.kind === 'custom') {
    return (
      <div role="cell" className={`${tableStyles.cell[align]} ${tableStyles.bodyCell}`}>
        {column.render(row)}
      </div>
    );
  }

  const tone = typeof column.tone === 'function' ? column.tone(row) : (column.tone ?? 'primary');
  const font = column.font ?? 'code';

  return (
    <div role="cell" className={`${tableStyles.cell[align]} ${tableStyles.bodyCell}`}>
      <span className={tableStyles.text({ font, density, tone })}>{column.value(row)}</span>
    </div>
  );
}

function Row<Row>({
  columns,
  row,
  density,
  index,
}: {
  columns: readonly TableColumn<Row>[];
  row: Row;
  density: TableDensity;
  index: number;
}): ReactElement {
  return (
    <div role="row" aria-rowindex={index + 2} className={tableStyles.row[density]}>
      {columns.map(column => (
        <Cell key={column.key} column={column} row={row} density={density} />
      ))}
    </div>
  );
}

type RowsProps<Row> = Pick<TableProps<Row>, 'columns' | 'rows' | 'rowKey'> & {
  density: TableDensity;
};

// Figma's rows: 41px compact, 45px comfortable. Only a first guess; each row is measured.
const rowHeight: Record<TableDensity, number> = { compact: 41, comfortable: 45 };

function VirtualRows<Row>({
  columns,
  rows,
  rowKey,
  density,
  scroller,
}: RowsProps<Row> & { scroller: () => HTMLElement | null }): ReactElement {
  const virtualizer = useVirtualizer({
    count: rows.length,
    getScrollElement: scroller,
    estimateSize: () => rowHeight[density],
    getItemKey: index => rowKey(rows[index]!),
    overscan: 8,
  });

  return (
    <div
      role="rowgroup"
      className={tableStyles.virtualBody}
      style={{ height: virtualizer.getTotalSize() }}
    >
      {virtualizer.getVirtualItems().map(item => (
        <div
          key={item.key}
          ref={virtualizer.measureElement}
          data-index={item.index}
          role="presentation"
          className={tableStyles.virtualRow}
          style={{ transform: `translateY(${item.start}px)` }}
        >
          <Row columns={columns} row={rows[item.index]!} density={density} index={item.index} />
        </div>
      ))}
    </div>
  );
}

/** An open table: no card, a ruled heading row and ruled body rows. */
export function Table<Row>({
  label,
  columns,
  rows,
  rowKey,
  density = 'compact',
  sort,
  onSortChange,
  empty,
  footer,
  virtualized,
}: TableProps<Row>): ReactElement {
  const scroller = useRef<HTMLDivElement>(null);
  const template = { '--hc-table-columns': columns.map(column => track(column.width)).join(' ') };

  const head = (
    <div role="rowgroup" className={virtualized ? tableStyles.stickyHead : undefined}>
      <div role="row" aria-rowindex={1} className={tableStyles.headerRow[density]}>
        {columns.map(column => {
          const align = column.align ?? 'start';
          const direction = sort?.key === column.key ? sort.direction : undefined;
          const icon = direction ? (
            <Icon name={direction === 'asc' ? 'sort-ascending' : 'sort-descending'} size={12} />
          ) : null;
          const text = (
            <>
              {align === 'end' ? icon : null}
              <span className={tableStyles.headerLabel}>{column.header}</span>
              {align === 'start' ? icon : null}
            </>
          );
          return (
            <div
              key={column.key}
              role="columnheader"
              aria-sort={
                column.sortable
                  ? direction === 'asc'
                    ? 'ascending'
                    : direction === 'desc'
                      ? 'descending'
                      : 'none'
                  : undefined
              }
              className={tableStyles.cell[align]}
            >
              {column.sortable && onSortChange ? (
                <button
                  type="button"
                  className={tableStyles.header({
                    density,
                    sorted: direction !== undefined,
                    button: true,
                  })}
                  onClick={() =>
                    onSortChange({
                      key: column.key,
                      direction: direction === 'desc' ? 'asc' : 'desc',
                    })
                  }
                >
                  {text}
                </button>
              ) : (
                <span className={tableStyles.header({ density, sorted: direction !== undefined })}>
                  {text}
                </span>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );

  const body =
    rows.length === 0 ? (
      empty ? (
        <div role="rowgroup">
          <div role="row" className={tableStyles.emptyRow[density]}>
            <div role="cell" aria-colspan={columns.length}>
              <BlockMessage kind="empty" action={empty.action}>
                {empty.message}
              </BlockMessage>
            </div>
          </div>
        </div>
      ) : null
    ) : virtualized ? (
      <VirtualRows
        columns={columns}
        rows={rows}
        rowKey={rowKey}
        density={density}
        scroller={() => scroller.current}
      />
    ) : (
      <div role="rowgroup">
        {rows.map((row, index) => (
          <Row key={rowKey(row)} columns={columns} row={row} density={density} index={index} />
        ))}
      </div>
    );

  return (
    <div className={tableStyles.root} style={template as CSSProperties}>
      <div
        ref={scroller}
        role="table"
        aria-label={label}
        aria-rowcount={rows.length + 1}
        className={virtualized ? tableStyles.scroller : undefined}
        style={virtualized ? { maxHeight: `${virtualized.height / 16}rem` } : undefined}
        // A scrolling region has to be reachable by keyboard.
        // oxlint-disable-next-line jsx-a11y/no-noninteractive-tabindex -- scrollable region
        tabIndex={virtualized ? 0 : undefined}
      >
        {head}
        {body}
      </div>
      {footer ? (
        <div className={tableStyles.footer[density]}>
          <span className={tableStyles.footerText}>{footer.text}</span>
          {footer.action ? (
            <Button
              size="sm"
              variant={footer.action.variant ?? 'secondary'}
              icon={footer.action.icon}
              disabled={footer.action.disabled}
              onClick={footer.action.onClick}
            >
              {footer.action.label}
            </Button>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}
