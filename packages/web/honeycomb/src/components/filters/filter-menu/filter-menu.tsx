import { useRef, useState, type KeyboardEvent, type ReactElement, type ReactNode } from 'react';
import { Popover as BasePopover } from '@base-ui/react/popover';
import { useRender } from '@base-ui/react/use-render';
import { space } from '@graphql-hive/design-tokens';
import {
  Icon,
  ItemEnd,
  MenuDivider,
  RowContent,
  ToggleMark,
  type IconName,
} from '@graphql-hive/honeycomb-primitives';
import { floatingStyles } from '@graphql-hive/honeycomb-primitives/components/floating/floating/floating.css';
import { menuStyles } from '@graphql-hive/honeycomb-primitives/components/floating/menu/menu.css';
import { filterMenuStyles } from './filter-menu.css';

type RowBase = {
  /** Must be unique in the menu. */
  id: string;
  label: string;
  icon?: IconName;
  disabled?: boolean;
};

/** A row that opens what sets one filter, beside the menu. */
export type FilterMenuFilterEntry = RowBase & {
  type?: 'filter';
  /** Quiet text at the row's end: what the filter is set to, such as "Last 7 days". */
  value?: ReactNode;
  /** `menu` has an edge and padding, for a list of rows such as saved filters; `panel` is for a FilterPanel. */
  kind?: 'menu' | 'panel';
  /** What opens beside the row: a FilterPanel, a DateRangeMenu or a SavedFilterList. */
  panel: ReactNode;
};

/** A row that opens a second list of filters, such as Metadata's names. One level only. */
export type FilterMenuNestedEntry = RowBase & {
  type: 'nested';
  items: readonly FilterMenuFilterEntry[];
};

/** An on or off setting. It gets no chip. */
export type FilterMenuToggleEntry = RowBase & {
  type: 'toggle';
  checked: boolean;
  onCheckedChange: (checked: boolean) => void;
};

/** A row that does something or goes somewhere, such as Manage saved filters. */
export type FilterMenuActionEntry = RowBase & {
  type: 'action';
  /** Shows a check at the row's end: the saved filter that is on. */
  current?: boolean;
  onSelect?: () => void;
  href?: string;
  /** The router's link, such as TanStack's `<Link to="…" />`. Used with `href`. */
  render?: useRender.RenderProp;
};

export type FilterMenuDividerEntry = { type: 'divider' };

export type FilterMenuEntry =
  | FilterMenuFilterEntry
  | FilterMenuNestedEntry
  | FilterMenuToggleEntry
  | FilterMenuActionEntry
  | FilterMenuDividerEntry;

export type FilterMenuProps = {
  /** Names the menu for assistive technology: "Filters". */
  label: string;
  /** One row per filter the page has, top to bottom. */
  items: readonly (FilterMenuEntry | false | null | undefined)[];
};

type Row = Exclude<FilterMenuEntry, FilterMenuDividerEntry>;

const caret = (
  <span className={menuStyles.trailing}>
    <Icon name="caret-right" />
  </span>
);

// Left goes back to the menu, unless the person is moving through text they typed.
const leavesPanel = (event: KeyboardEvent<HTMLElement>): boolean => {
  if (event.key !== 'ArrowLeft') {
    return false;
  }
  const target = event.target;
  return !(target instanceof HTMLInputElement) || target.value === '';
};

type ListProps = FilterMenuProps & { nested?: boolean };

/** The rows alone, for a list that opens beside the menu, such as the SavedFilterList. */
export function FilterMenuList({ label, items, nested = false }: ListProps): ReactElement {
  const entries = items.filter((entry): entry is FilterMenuEntry => !!entry);
  const rows = entries.filter((entry): entry is Row => entry.type !== 'divider');
  // The tab stop is the row last pointed at or focused while it is still there and enabled, else
  // the first row that can take it. Rows can arrive after the list, as when they load.
  const [picked, setPicked] = useState<string>();
  const stops = rows.filter(row => !row.disabled);
  const active = stops.some(row => row.id === picked) ? picked : stops[0]?.id;
  const [open, setOpen] = useState<string>();
  const [keyboard, setKeyboard] = useState(false);
  const list = useRef<HTMLDivElement>(null);

  const focus = (id: string) => {
    setPicked(id);
    list.current?.querySelector<HTMLElement>(`[data-row="${CSS.escape(id)}"]`)?.focus();
  };

  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    // Keys pressed inside an open panel belong to the panel, a list of rows included.
    const target = event.target instanceof HTMLElement ? event.target : undefined;
    const id = target?.dataset.row;
    if (id === undefined || target?.closest('[role="menu"]') !== list.current) {
      return;
    }
    const enabled = rows.filter(row => !row.disabled);
    const at = enabled.findIndex(row => row.id === id);
    const moves: Record<string, number> = {
      ArrowDown: (at + 1) % enabled.length,
      ArrowUp: (at - 1 + enabled.length) % enabled.length,
      Home: 0,
      End: enabled.length - 1,
    };
    const move = moves[event.key];
    const row = enabled[at];
    if (move !== undefined) {
      event.preventDefault();
      setKeyboard(true);
      focus(enabled[move]!.id);
    } else if (
      event.key === 'ArrowRight' &&
      row &&
      row.type !== 'toggle' &&
      row.type !== 'action'
    ) {
      event.preventDefault();
      setKeyboard(true);
      setOpen(row.id);
    }
  };

  const shared = (row: Row) => ({
    className: `${menuStyles.row} ${filterMenuStyles.button}`,
    'data-row': row.id,
    tabIndex: row.id === active ? 0 : -1,
    disabled: row.disabled,
    ...(row.disabled ? { 'data-disabled': '' } : {}),
    ...(row.id === active ? { 'data-highlighted': '' } : {}),
    onPointerMove: () => {
      setKeyboard(false);
      setPicked(row.id);
    },
    onFocus: () => setPicked(row.id),
  });

  return (
    <div
      ref={list}
      role="menu"
      tabIndex={-1}
      aria-label={label}
      className={nested ? filterMenuStyles.nested : filterMenuStyles.list}
      {...(keyboard ? { 'data-keyboard': '' } : {})}
      onKeyDown={onKeyDown}
    >
      {entries.map((entry, index) => {
        if (entry.type === 'divider') {
          return <MenuDivider key={`divider-${index}`} />;
        }
        if (entry.type === 'toggle') {
          return <ToggleRow key={entry.id} entry={entry} shared={shared(entry)} />;
        }
        if (entry.type === 'action') {
          return <Action key={entry.id} entry={entry} shared={shared(entry)} />;
        }
        return (
          <PanelRow
            key={entry.id}
            row={entry}
            shared={shared(entry)}
            open={open === entry.id}
            onOpenChange={next =>
              setOpen(current => (next ? entry.id : current === entry.id ? undefined : current))
            }
            onLeave={() => setOpen(undefined)}
          />
        );
      })}
    </div>
  );
}

type ToggleRowProps = { entry: FilterMenuToggleEntry; shared: Record<string, unknown> };

function ToggleRow({ entry, shared }: ToggleRowProps): ReactElement {
  return (
    <button
      type="button"
      role="menuitemcheckbox"
      aria-checked={entry.checked}
      {...shared}
      onClick={() => entry.onCheckedChange(!entry.checked)}
    >
      <RowContent icon={entry.icon} end={<ToggleMark checked={entry.checked} />}>
        {entry.label}
      </RowContent>
    </button>
  );
}

type PanelRowProps = {
  row: FilterMenuFilterEntry | FilterMenuNestedEntry;
  shared: Record<string, unknown>;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** Left arrow in the panel goes back to the row. */
  onLeave: () => void;
};

// A row that opens a panel or another list beside the menu.
function PanelRow({ row, shared, open, onOpenChange, onLeave }: PanelRowProps): ReactElement {
  return (
    <BasePopover.Root open={open} onOpenChange={next => onOpenChange(next)}>
      <BasePopover.Trigger
        openOnHover
        delay={100}
        closeDelay={150}
        render={<button type="button" role="menuitem" />}
        {...shared}
      >
        <RowContent
          icon={row.icon}
          type={row.type === 'nested' ? undefined : row.value}
          end={caret}
        >
          {row.label}
        </RowContent>
      </BasePopover.Trigger>
      <BasePopover.Portal>
        <BasePopover.Positioner
          side="right"
          align="start"
          sideOffset={space[2] + space[1.5]}
          alignOffset={row.type === 'nested' || row.kind === 'menu' ? -space[2] : 0}
          className={floatingStyles.positioner}
        >
          <BasePopover.Popup
            aria-label={row.label}
            className={floatingStyles.floating({
              kind: row.type === 'nested' ? 'menu' : (row.kind ?? 'panel'),
            })}
            onKeyDown={event => {
              if (leavesPanel(event)) {
                event.stopPropagation();
                onLeave();
              }
            }}
          >
            {row.type === 'nested' ? (
              <FilterMenuList label={row.label} items={row.items} nested />
            ) : (
              row.panel
            )}
          </BasePopover.Popup>
        </BasePopover.Positioner>
      </BasePopover.Portal>
    </BasePopover.Root>
  );
}

type ActionProps = { entry: FilterMenuActionEntry; shared: Record<string, unknown> };

function Action({ entry, shared }: ActionProps): ReactElement {
  const { disabled, ...rest } = shared;
  return useRender({
    defaultTagName: entry.href === undefined ? 'button' : 'a',
    render: entry.render,
    props: {
      ...rest,
      ...(entry.href === undefined ? { type: 'button' as const, disabled } : { href: entry.href }),
      role: 'menuitem',
      ...(entry.current ? { 'aria-current': true } : {}),
      onClick: entry.onSelect,
      children: (
        <RowContent icon={entry.icon} end={entry.current ? <ItemEnd selected /> : undefined}>
          {entry.label}
        </RowContent>
      ),
    },
  });
}

/**
 * What the Filter button opens: one row per filter the page has. A row opens its panel beside the
 * menu, on hover, on click and with the Right arrow key. It goes in a FilterRow's `menu`, with
 * `kind: 'menu'`.
 */
export function FilterMenu({ label, items }: FilterMenuProps): ReactElement {
  return <FilterMenuList label={label} items={items} />;
}
