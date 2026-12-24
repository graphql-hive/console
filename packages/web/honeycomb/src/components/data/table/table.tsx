import { useRef, type CSSProperties, type ReactElement, type ReactNode } from 'react';
import { useRender } from '@base-ui/react/use-render';
import {
  Button,
  Checkbox,
  CodeLabel,
  Icon,
  Menu,
  ScrollArea,
  Status,
  type ButtonAction,
  type CodeLabelProps,
  type MenuItems,
  type StatusProps,
} from '@graphql-hive/honeycomb-primitives';
import { inert } from '@graphql-hive/honeycomb-primitives/inert';
import { skeletonStyles } from '@graphql-hive/honeycomb-primitives/styles/skeleton.css';
import { useVirtualizer } from '@tanstack/react-virtual';
import { BlockMessage, type BlockMessageProps } from '../../blocks/block-message/block-message';
import { barStyles } from '../bars/bar.css';
import { tableStyles } from './table.css';

export type TableDensity = 'compact' | 'comfortable';

export type TableSort = { key: string; direction: 'asc' | 'desc' };

export type TableTextTone = 'primary' | 'secondary' | 'tertiary' | 'danger';

export type TableStatus = { tone?: StatusProps['tone']; label: ReactNode };

export type TableLabel = Pick<CodeLabelProps, 'tone' | 'icon' | 'dot'> & { label: string };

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
        /** An operation: its short hash, then its name, which truncates. */
        kind: 'operation';
        operation: (row: Row) => { hash: string; name: string };
      }
    | {
        /** A schema field: its name, a colon and its type, as `User.legacyId : String`. */
        kind: 'signature';
        signature: (row: Row) => {
          name: string;
          type?: string;
          /** `secondary` quiets the name, for a field nothing uses. */
          tone?: 'primary' | 'secondary';
        };
      }
    | {
        /** Up to two Code labels, then a count of the rest: "+3". */
        kind: 'labels';
        labels: (row: Row) => readonly TableLabel[];
        /** How many labels to show before the count. Two without it. */
        max?: number;
      }
    | {
        /** A share of a total as a bar. Put the number in a column beside it. */
        kind: 'bar';
        /** From 0 to 1. */
        share: (row: Row) => number;
      }
    | {
        /** Row selection. The heading holds the box that selects every row. Needs `selected`. */
        kind: 'checkbox';
        labels: { selectAll: string; selectRow: (row: Row) => string };
      }
    | {
        /**
         * At the end of a row: one small button, a menu of steps behind a "more" button, or both.
         * A row whose menu has no items gets no "more" button.
         */
        kind: 'action';
        action?: (row: Row) => ButtonAction | undefined;
        /** A row menu behind a ⋯ button. The column's heading is read out but not shown. */
        menu?: { label: (row: Row) => string; items: (row: Row) => MenuItems };
      }
    | {
        /** Anything that has no kind of its own, such as an icon with text or a link. */
        kind: 'custom';
        /** `link` wraps the part that names the row in the row's link, on a cell with `holdsLink`. */
        render: (row: Row, link: (content: ReactNode) => ReactNode) => ReactNode;
        /** This cell holds the row's link or button, in place of the first text cell. */
        holdsLink?: boolean;
        /** The cell holds controls of its own, so it sits over a row that is a link or a button. */
        interactive?: boolean;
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
  /** The keys of the selected rows, for a `checkbox` column. */
  selected?: readonly string[];
  onSelectedChange?: (selected: string[]) => void;
  /**
   * Makes a row a link: its first text or operation cell holds the link and the whole row is the
   * click target. Buttons and boxes in the row keep working.
   */
  rowHref?: (row: Row) => string | undefined;
  /** The router's link for a row, such as TanStack's `<Link to="…" />`. Used with `rowHref`. */
  rowRender?: (row: Row) => useRender.RenderProp | undefined;
  /** The row being read, such as the field a panel under the table reports on. It is filled. */
  rowCurrent?: (row: Row) => boolean;
  /**
   * Dims a row that is set apart, such as a field hidden from the API. A `custom` cell keeps its
   * own look, so it can hold the label that says why.
   */
  rowQuiet?: (row: Row) => boolean;
  /**
   * Keeps a row in the table but folded away, so that it opens and closes with motion when the
   * answer changes, such as rows a switch over the table shows. A folded row can't be reached.
   */
  rowFolded?: (row: Row) => boolean;
  /**
   * What a row opens under itself, such as an editor for it. Return nothing for a closed row. The
   * row is filled while it is open.
   */
  rowDetail?: (row: Row) => ReactNode;
  /**
   * Makes a row a button that opens and closes its `rowDetail`: the first text cell holds the
   * button and the whole row is the click target. Not with `rowHref`.
   */
  onRowToggle?: (row: Row) => void;
  /** With `onRowToggle`: which rows open. Every row by default. */
  rowToggles?: (row: Row) => boolean;
  /** Draws this many placeholder rows in place of `rows` while the first page loads. */
  loading?: number;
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

// Bar lengths vary across a loading table so it doesn't read as real data.
const skeletonLengths = ['long', 'medium', 'short'] as const;

type Selection = { selected: ReadonlySet<string>; toggle: (key: string) => void };

type DistributiveOmit<Type, Key extends PropertyKey> = Type extends unknown
  ? Omit<Type, Key>
  : never;

type RowLinkProps = { children: ReactNode } & (
  | { href: string; render?: useRender.RenderProp }
  | { onClick: () => void; expanded: boolean }
);

function RowLink(props: RowLinkProps): ReactElement {
  return 'onClick' in props ? (
    <button
      type="button"
      className={`${tableStyles.rowLink} ${tableStyles.rowButton}`}
      aria-expanded={props.expanded}
      onClick={props.onClick}
    >
      {props.children}
    </button>
  ) : (
    <RowAnchor {...props} />
  );
}

function RowAnchor({
  href,
  render,
  children,
}: {
  href: string;
  render?: useRender.RenderProp;
  children: ReactNode;
}): ReactElement {
  return useRender({
    defaultTagName: 'a',
    render,
    props: { href, className: tableStyles.rowLink, children },
  });
}

type CellProps<Row> = {
  column: TableColumn<Row>;
  row: Row;
  rowId: string;
  density: TableDensity;
  selection?: Selection;
  /** Set on the one cell that holds the row's link. */
  link?: DistributiveOmit<RowLinkProps, 'children'>;
};

function Cell<Row>({ column, row, rowId, density, selection, link }: CellProps<Row>): ReactElement {
  const align = column.align ?? 'start';
  const cell = `${tableStyles.cell[align]} ${tableStyles.bodyCell}`;
  const linked = (content: ReactNode) => (link ? <RowLink {...link}>{content}</RowLink> : content);

  if (column.kind === 'status') {
    const status = column.status(row);
    return (
      <div role="cell" className={cell}>
        {status ? <Status tone={status.tone}>{status.label}</Status> : null}
      </div>
    );
  }

  if (column.kind === 'custom') {
    return (
      <div
        role="cell"
        data-custom=""
        className={column.interactive ? `${cell} ${tableStyles.raised}` : cell}
      >
        {column.render(row, linked)}
      </div>
    );
  }

  if (column.kind === 'operation') {
    const { hash, name } = column.operation(row);
    return (
      <div role="cell" className={cell}>
        {linked(
          <span className={tableStyles.operation}>
            <span className={tableStyles.hash}>{hash}</span>
            <span className={tableStyles.text({ font: 'code', density, tone: 'primary' })}>
              {name}
            </span>
          </span>,
        )}
      </div>
    );
  }

  if (column.kind === 'signature') {
    const { name, type, tone = 'primary' } = column.signature(row);
    return (
      <div role="cell" className={cell}>
        {linked(
          <span className={tableStyles.signature}>
            <span className={tableStyles.text({ font: 'code', density: 'compact', tone })}>
              {name}
            </span>
            {type === undefined ? null : (
              <>
                <span className={tableStyles.hash}>:</span>
                <span className={tableStyles.signatureType}>{type}</span>
              </>
            )}
          </span>,
        )}
      </div>
    );
  }

  if (column.kind === 'labels') {
    const labels = column.labels(row);
    const max = column.max ?? 2;
    return (
      <div role="cell" className={cell}>
        <span className={tableStyles.labels}>
          {labels.slice(0, max).map(({ label, ...look }) => (
            <CodeLabel key={label} {...look} truncate>
              {label}
            </CodeLabel>
          ))}
          {labels.length > max ? (
            <span className={tableStyles.more}>+{labels.length - max}</span>
          ) : null}
        </span>
      </div>
    );
  }

  if (column.kind === 'bar') {
    const share = Math.min(1, Math.max(0, column.share(row)));
    return (
      <div role="cell" className={cell} aria-hidden>
        <span className={`${barStyles.track} ${tableStyles.fullWidth}`}>
          <span className={barStyles.fill} style={{ width: `${share * 100}%` }} />
        </span>
      </div>
    );
  }

  if (column.kind === 'checkbox') {
    return (
      <div role="cell" className={`${cell} ${tableStyles.raised}`}>
        {selection ? (
          <Checkbox
            aria-label={column.labels.selectRow(row)}
            checked={selection.selected.has(rowId)}
            onCheckedChange={() => selection.toggle(rowId)}
          />
        ) : null}
      </div>
    );
  }

  if (column.kind === 'action') {
    const action = column.action?.(row);
    const menuItems = column.menu?.items(row);
    return (
      <div
        role="cell"
        className={`${tableStyles.cell.end} ${tableStyles.bodyCell} ${tableStyles.raised}`}
      >
        <span className={tableStyles.actions}>
          {action ? (
            <Button
              size="sm"
              variant={action.variant ?? 'secondary'}
              icon={action.icon}
              disabled={action.disabled}
              onClick={action.onClick}
            >
              {action.label}
            </Button>
          ) : null}
          {menuItems?.length ? (
            <Menu
              align="end"
              items={menuItems}
              trigger={
                <Button
                  iconOnly
                  size="sm"
                  variant="ghost"
                  icon="dots-three"
                  label={column.menu?.label(row) ?? ''}
                />
              }
            />
          ) : null}
        </span>
      </div>
    );
  }

  const tone = typeof column.tone === 'function' ? column.tone(row) : (column.tone ?? 'primary');
  const font = column.font ?? 'code';

  return (
    <div role="cell" className={cell}>
      {linked(
        <span className={tableStyles.text({ font, density, tone })}>{column.value(row)}</span>,
      )}
    </div>
  );
}

type RowProps<Row> = Pick<
  TableProps<Row>,
  | 'columns'
  | 'rowKey'
  | 'rowHref'
  | 'rowRender'
  | 'rowCurrent'
  | 'rowQuiet'
  | 'rowFolded'
  | 'rowDetail'
  | 'onRowToggle'
  | 'rowToggles'
> & {
  row: Row;
  density: TableDensity;
  index: number;
  selection?: Selection;
};

const holdsLink = (column: TableColumn<never>): boolean =>
  (column.kind === 'custom' && column.holdsLink === true) ||
  column.kind === undefined ||
  column.kind === 'text' ||
  column.kind === 'operation' ||
  column.kind === 'signature';

function Row<Row>({
  columns,
  row,
  rowKey,
  rowHref,
  rowRender,
  rowCurrent,
  rowQuiet,
  rowFolded,
  onRowToggle,
  rowToggles,
  rowDetail,
  density,
  index,
  selection,
}: RowProps<Row>): ReactElement {
  const rowId = rowKey(row);
  const href = rowHref?.(row);
  const toggles = !!onRowToggle && (rowToggles?.(row) ?? true);
  const custom = columns.findIndex(column => column.kind === 'custom' && column.holdsLink);
  const linkAt =
    href === undefined && !toggles ? -1 : custom >= 0 ? custom : columns.findIndex(holdsLink);
  const isSelected = selection?.selected.has(rowId) ?? false;
  const current = rowCurrent?.(row) ?? false;
  const detail = rowDetail?.(row);
  const open = detail !== undefined && detail !== null && detail !== false;

  const cells = (
    <div
      role="row"
      aria-rowindex={index + 2}
      aria-selected={selection ? isSelected : undefined}
      aria-current={current || undefined}
      aria-expanded={rowDetail && (toggles || !onRowToggle) ? open : undefined}
      className={tableStyles.row[density]}
      {...(isSelected || open || current ? { 'data-selected': '' } : {})}
      {...(rowQuiet?.(row) ? { 'data-quiet': '' } : {})}
    >
      {columns.map((column, at) => (
        <Cell
          key={column.key}
          column={column}
          row={row}
          rowId={rowId}
          density={density}
          selection={selection}
          link={
            at !== linkAt
              ? undefined
              : href !== undefined
                ? { href, render: rowRender?.(row) }
                : toggles
                  ? { onClick: () => onRowToggle?.(row), expanded: open }
                  : undefined
          }
        />
      ))}
    </div>
  );

  if (rowFolded) {
    const folded = rowFolded(row);
    return (
      <div
        role="presentation"
        className={tableStyles.fold}
        {...(folded ? { 'data-folded': '' } : {})}
        {...inert(folded)}
      >
        <div role="presentation" className={tableStyles.foldInner}>
          {cells}
        </div>
      </div>
    );
  }

  return open ? (
    <>
      {cells}
      <div role="row">
        <div role="cell" aria-colspan={columns.length} className={tableStyles.detail[density]}>
          {detail}
        </div>
      </div>
    </>
  ) : (
    cells
  );
}

type RowsProps<Row> = Pick<
  TableProps<Row>,
  | 'columns'
  | 'rows'
  | 'rowKey'
  | 'rowHref'
  | 'rowRender'
  | 'rowCurrent'
  | 'rowQuiet'
  | 'rowFolded'
  | 'rowDetail'
  | 'onRowToggle'
  | 'rowToggles'
> & {
  density: TableDensity;
  selection?: Selection;
};

// Figma's rows: 41px compact, 45px comfortable. Only a first guess; each row is measured.
const rowHeight: Record<TableDensity, number> = { compact: 41, comfortable: 45 };

function VirtualRows<Row>({
  columns,
  rows,
  rowKey,
  rowHref,
  rowRender,
  rowCurrent,
  rowQuiet,
  rowFolded,
  onRowToggle,
  rowToggles,
  rowDetail,
  density,
  selection,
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
          <Row
            columns={columns}
            row={rows[item.index]!}
            rowKey={rowKey}
            rowHref={rowHref}
            rowRender={rowRender}
            rowCurrent={rowCurrent}
            rowQuiet={rowQuiet}
            rowFolded={rowFolded}
            onRowToggle={onRowToggle}
            rowToggles={rowToggles}
            rowDetail={rowDetail}
            density={density}
            index={item.index}
            selection={selection}
          />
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
  selected,
  onSelectedChange,
  rowHref,
  rowRender,
  rowCurrent,
  rowQuiet,
  rowFolded,
  onRowToggle,
  rowToggles,
  rowDetail,
  loading,
  empty,
  footer,
  virtualized,
}: TableProps<Row>): ReactElement {
  const scroller = useRef<HTMLDivElement>(null);
  const template = { '--hc-table-columns': columns.map(column => track(column.width)).join(' ') };

  const chosen = new Set(selected);
  const selection: Selection | undefined =
    selected && onSelectedChange
      ? {
          selected: chosen,
          toggle: key =>
            onSelectedChange(
              chosen.has(key) ? selected.filter(other => other !== key) : [...selected, key],
            ),
        }
      : undefined;
  const allSelected = rows.length > 0 && rows.every(row => chosen.has(rowKey(row)));

  const head = (
    <div role="rowgroup" className={virtualized ? tableStyles.stickyHead : undefined}>
      <div role="row" aria-rowindex={1} className={tableStyles.headerRow[density]}>
        {columns.map(column => {
          if (column.kind === 'checkbox') {
            return (
              <div key={column.key} role="columnheader" className={tableStyles.cell.start}>
                {selection ? (
                  <Checkbox
                    aria-label={column.labels.selectAll}
                    checked={allSelected}
                    indeterminate={!allSelected && chosen.size > 0}
                    disabled={rows.length === 0}
                    onCheckedChange={() =>
                      onSelectedChange?.(allSelected ? [] : rows.map(row => rowKey(row)))
                    }
                  />
                ) : null}
              </div>
            );
          }
          const align = column.kind === 'action' ? 'end' : (column.align ?? 'start');
          const direction = sort?.key === column.key ? sort.direction : undefined;
          const icon = direction ? (
            <Icon name={direction === 'asc' ? 'sort-ascending' : 'sort-descending'} size={12} />
          ) : null;
          const text = (
            <>
              {align === 'end' ? icon : null}
              <span
                className={
                  column.kind === 'action' && column.menu
                    ? tableStyles.headerHidden
                    : tableStyles.headerLabel
                }
              >
                {column.header}
              </span>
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
    loading !== undefined ? (
      <div role="rowgroup" aria-busy>
        {Array.from({ length: loading }, (_, index) => (
          <div key={index} role="row" className={tableStyles.row[density]} aria-hidden>
            {columns.map((column, at) => {
              const align = column.align ?? 'start';
              const length = skeletonLengths[(index + at) % skeletonLengths.length]!;
              return (
                <div
                  key={column.key}
                  role="cell"
                  className={`${tableStyles.cell[align]} ${tableStyles.bodyCell}`}
                >
                  {column.kind === 'checkbox' || column.kind === 'action' ? null : (
                    <span className={`${skeletonStyles.bar} ${tableStyles.skeleton[length]}`} />
                  )}
                </div>
              );
            })}
          </div>
        ))}
      </div>
    ) : rows.length === 0 ? (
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
        rowHref={rowHref}
        rowRender={rowRender}
        rowCurrent={rowCurrent}
        rowQuiet={rowQuiet}
        rowFolded={rowFolded}
        onRowToggle={onRowToggle}
        rowToggles={rowToggles}
        rowDetail={rowDetail}
        density={density}
        selection={selection}
        scroller={() => scroller.current}
      />
    ) : (
      <div role="rowgroup">
        {rows.map((row, index) => (
          <Row
            key={rowKey(row)}
            columns={columns}
            row={row}
            rowKey={rowKey}
            rowHref={rowHref}
            rowRender={rowRender}
            rowCurrent={rowCurrent}
            rowQuiet={rowQuiet}
            rowFolded={rowFolded}
            onRowToggle={onRowToggle}
            rowToggles={rowToggles}
            rowDetail={rowDetail}
            density={density}
            index={index}
            selection={selection}
          />
        ))}
      </div>
    );

  const table = (
    <div role="table" aria-label={label} aria-rowcount={rows.length + 1}>
      {head}
      {body}
    </div>
  );

  return (
    <div className={tableStyles.root} style={template as CSSProperties}>
      {virtualized ? (
        <ScrollArea label={label} maxHeight={virtualized.height} viewportRef={scroller}>
          {table}
        </ScrollArea>
      ) : (
        table
      )}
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
