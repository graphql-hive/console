import {
  createContext,
  useContext,
  useEffect,
  useRef,
  useState,
  type ReactElement,
  type ReactNode,
} from 'react';
import { Menu as BaseMenu } from '@base-ui/react/menu';
import { space } from '@graphql-hive/design-tokens';
import { useLatest } from '../../../hooks/use-latest';
import { Icon, type IconName } from '../../foundations/icon/icon';
import { CheckboxMark } from '../../primitives/checkbox/checkbox-mark';
import { Count } from '../../primitives/count/count';
import { KeyCombo } from '../../primitives/kbd/kbd';
import { Link, type LinkKind } from '../../primitives/link/link';
import type { StatusProps } from '../../primitives/status/status';
import { Tag } from '../../primitives/tag/tag';
import { ToggleMark } from '../../primitives/toggle/toggle-mark';
import { Popover } from '../popover/popover';
import { Tooltip } from '../tooltip/tooltip';
import { statusStyles } from '../../primitives/status/status.css';
import { floatingStyles } from '../floating/floating.css';
import { menuStyles } from './menu.css';

// Whether the menu is being driven by the keyboard. Submenus read it for their own popup.
const KeyboardContext = createContext(false);

// A panel row keeps the menu open while its panel has the focus, and closes it with the panel.
const PanelContext = createContext<{ hold: (held: boolean) => void; close: () => void }>({
  hold: () => undefined,
  close: () => undefined,
});

export type MenuProps = {
  /** The element that opens the menu. It must take a ref and spread its props. */
  trigger: ReactElement<Record<string, unknown>>;
  side?: 'top' | 'right' | 'bottom' | 'left';
  align?: 'start' | 'center' | 'end';
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
  /** The gap between the trigger and the menu, in px. */
  sideOffset?: number;
  /** At least 296px wide, for a menu of many rows with icons at both ends. */
  wide?: boolean;
  /** `sm` draws tighter rows in smaller text, for the menu of a small control. */
  size?: 'md' | 'sm';
  /** Where focus goes when the menu closes, the trigger by default. */
  finalFocus?: BaseMenu.Popup.Props['finalFocus'];
  /** The rows, top to bottom. */
  items: MenuItems;
};

/** A list of actions that opens from a trigger, with arrow keys, typeahead and Escape. */
export function Menu({
  trigger,
  side = 'bottom',
  align = 'start',
  open,
  defaultOpen,
  onOpenChange,
  sideOffset = space[1.5],
  wide = false,
  size = 'md',
  finalFocus,
  items,
}: MenuProps): ReactElement {
  // Hover and keyboard focus look different, and CSS can't tell them apart on a focused row.
  const [keyboard, setKeyboard] = useState(false);
  const [own, setOwn] = useState(defaultOpen ?? false);
  const shown = open ?? own;
  const held = useRef(false);
  useEffect(() => {
    if (!shown) held.current = false;
  }, [shown]);
  const change = (next: boolean) => {
    setOwn(next);
    onOpenChange?.(next);
  };
  // eslint-disable-next-line react/hook-use-state
  const [panel] = useState(() => ({
    hold: (next: boolean) => {
      held.current = next;
    },
    close: () => latestChange.current(false),
  }));
  const latestChange = useLatest(change);

  return (
    <BaseMenu.Root
      open={shown}
      onOpenChange={(next, details) => {
        // Focus going into a row's panel is not a reason to close; the panel closes the menu.
        if (!next && held.current && details.reason !== 'escape-key') {
          details.cancel();
          return;
        }
        if (next) {
          setKeyboard('key' in details.event || (details.event as MouseEvent).detail === 0);
        }
        change(next);
      }}
    >
      <BaseMenu.Trigger render={trigger} />
      <BaseMenu.Portal>
        <BaseMenu.Positioner
          side={side}
          align={align}
          sideOffset={sideOffset}
          className={floatingStyles.positioner}
        >
          <BaseMenu.Popup
            className={[
              floatingStyles.floating({ kind: 'menu' }),
              menuStyles.list,
              wide && menuStyles.wide,
            ]
              .filter(Boolean)
              .join(' ')}
            finalFocus={finalFocus}
            onKeyDownCapture={() => setKeyboard(true)}
            onPointerMove={() => setKeyboard(false)}
            {...(keyboard ? { 'data-keyboard': '' } : {})}
            {...(size === 'sm' ? { 'data-size': 'sm' } : {})}
          >
            <KeyboardContext.Provider value={keyboard}>
              <PanelContext.Provider value={panel}>
                <MenuEntries items={items} />
              </PanelContext.Provider>
            </KeyboardContext.Provider>
          </BaseMenu.Popup>
        </BaseMenu.Positioner>
      </BaseMenu.Portal>
    </BaseMenu.Root>
  );
}

export type MenuRowProps = {
  /** A 16px icon before the title. */
  icon?: IconName;
  /** A second line under the title, which makes the row 48px tall. */
  subtitle?: ReactNode;
  disabled?: boolean;
  /** Moves the row in one level, under the row above it. */
  indent?: boolean;
  /** A neutral Tag after the title. */
  badge?: ReactNode;
  /** A dot at the row's end. `label` names the state for assistive technology. */
  status?: { tone: NonNullable<StatusProps['tone']>; label: string };
  /** A quiet word at the row's end that says what kind of thing the row is, such as Target. */
  type?: ReactNode;
  count?: ReactNode;
  /** Marks an item the person hasn't opened yet. */
  unseen?: boolean;
  /** The title. */
  children: ReactNode;
};

type RowSlots = MenuRowProps & { start?: ReactNode; end?: ReactNode };

export function rowAttributes({ indent, unseen }: Pick<MenuRowProps, 'indent' | 'unseen'>) {
  return {
    className: menuStyles.row,
    ...(indent ? { 'data-indent': '' } : {}),
    ...(unseen ? { 'data-unseen': '' } : {}),
  };
}

/** What every kind of row draws. For components that lay rows out without a Menu, such as the Navigator. */
export function RowContent({
  icon,
  subtitle,
  badge,
  status,
  type,
  count,
  start,
  end,
  children,
}: RowSlots): ReactElement {
  return (
    <>
      {start}
      {icon ? (
        <span className={menuStyles.lead}>
          <Icon name={icon} />
        </span>
      ) : null}
      <span className={menuStyles.text}>
        <span className={menuStyles.titleRow}>
          <span className={menuStyles.title}>{children}</span>
          {badge ? <Tag>{badge}</Tag> : null}
        </span>
        {subtitle ? <span className={menuStyles.subtitle}>{subtitle}</span> : null}
      </span>
      {status ? (
        <span className={statusStyles.dot[status.tone]} role="img" aria-label={status.label} />
      ) : null}
      {type ? <span className={menuStyles.type}>{type}</span> : null}
      {count === undefined ? null : <Count>{count}</Count>}
      {end}
    </>
  );
}

export type MenuItemAction = {
  icon: IconName;
  /** Names the action for assistive technology. */
  label: string;
  onClick: () => void;
};

type MenuItemProps = MenuRowProps & {
  /** `danger` is for an action that destroys something. */
  tone?: 'default' | 'danger';
  /** The page the person is on. */
  current?: boolean;
  /** Shows a check at the row's end, for the picked option in a list. The row is marked current for assistive technology. */
  selected?: boolean;
  /** The keys that do the same thing, shown as keycaps. */
  shortcut?: readonly string[];
  /** A 16px icon at the row's end: `caret-right` opens another level, `arrow-up-right` leaves Hive. */
  trailingIcon?: IconName;
  /** One or two icon actions that show while the row is hovered or focused. Pointer only. */
  actions?: readonly [MenuItemAction] | readonly [MenuItemAction, MenuItemAction];
  /** Makes the row a link. */
  href?: string;
  /** The element to render for a link row, an `a` by default. Pass a router's link here. */
  render?: BaseMenu.LinkItem.Props['render'];
  /** Whether choosing the row closes the menu. */
  closeOnClick?: boolean;
  onClick?: () => void;
};

type ItemEndProps = Pick<MenuItemProps, 'shortcut' | 'selected' | 'trailingIcon' | 'actions'> & {
  /** The action the keyboard is on, for a list that reaches actions with the arrow keys. */
  activeAction?: number;
};

/** The end of an item row: shortcut, check, trailing icon and hover actions. */
export function ItemEnd({
  shortcut,
  selected,
  trailingIcon,
  actions,
  activeAction,
}: ItemEndProps): ReactElement {
  return (
    <>
      {shortcut ? <KeyCombo keys={shortcut} size="sm" /> : null}
      {selected ? (
        <span className={menuStyles.check}>
          <Icon name="check" />
        </span>
      ) : null}
      {trailingIcon ? (
        <span className={menuStyles.trailing}>
          <Icon name={trailingIcon} />
        </span>
      ) : null}
      {actions ? (
        <span className={menuStyles.actions} data-count={actions.length}>
          {actions.map((action, index) => (
            <button
              key={action.label}
              type="button"
              tabIndex={-1}
              aria-label={action.label}
              className={menuStyles.action}
              {...(index === activeAction ? { 'data-active': '' } : {})}
              onClick={event => {
                event.stopPropagation();
                action.onClick();
              }}
            >
              <Icon name={action.icon} />
            </button>
          ))}
        </span>
      ) : null}
    </>
  );
}

/** One row of a menu: an action or a link. */
function MenuItem({
  tone = 'default',
  current = false,
  selected = false,
  shortcut,
  trailingIcon,
  actions,
  href,
  render,
  closeOnClick,
  onClick,
  disabled,
  ...row
}: MenuItemProps): ReactElement {
  const content = (
    <RowContent
      {...row}
      end={
        <ItemEnd
          shortcut={shortcut}
          selected={selected}
          trailingIcon={trailingIcon}
          actions={actions}
        />
      }
    />
  );

  const shared = {
    ...rowAttributes(row),
    ...(tone === 'danger' ? { 'data-tone': 'danger' } : {}),
    ...(current ? { 'aria-current': 'page' as const } : selected ? { 'aria-current': true } : {}),
    closeOnClick,
    onClick: onClick ? () => onClick() : undefined,
  };

  // Base UI's LinkItem has no disabled state, so a disabled link row renders as a disabled item.
  if (!disabled && (href !== undefined || render)) {
    return (
      <BaseMenu.LinkItem {...shared} href={href} render={render}>
        {content}
      </BaseMenu.LinkItem>
    );
  }

  return (
    <BaseMenu.Item {...shared} disabled={disabled}>
      {content}
    </BaseMenu.Item>
  );
}

type MenuSubmenuProps = Pick<MenuRowProps, 'icon' | 'subtitle' | 'disabled'> & {
  /** The title of the row that opens the submenu. */
  label: ReactNode;
  /** The rows of the submenu. */
  children: ReactNode;
};

/** A row that opens another menu beside it, on hover, on click and with the Right arrow key. */
function MenuSubmenu({ label, disabled, children, ...row }: MenuSubmenuProps): ReactElement {
  const keyboard = useContext(KeyboardContext);
  return (
    <BaseMenu.SubmenuRoot disabled={disabled}>
      <BaseMenu.SubmenuTrigger {...rowAttributes({})}>
        <RowContent
          {...row}
          end={
            <span className={menuStyles.trailing}>
              <Icon name="caret-right" />
            </span>
          }
        >
          {label}
        </RowContent>
      </BaseMenu.SubmenuTrigger>
      <BaseMenu.Portal>
        <BaseMenu.Positioner
          sideOffset={space[2] + space[1.5]}
          alignOffset={-space[2]}
          className={floatingStyles.positioner}
        >
          <BaseMenu.Popup
            className={`${floatingStyles.floating({ kind: 'menu' })} ${menuStyles.submenu}`}
            {...(keyboard ? { 'data-keyboard': '' } : {})}
          >
            {children}
          </BaseMenu.Popup>
        </BaseMenu.Positioner>
      </BaseMenu.Portal>
    </BaseMenu.SubmenuRoot>
  );
}

type MenuRadioGroupProps<Value extends string> = {
  value: Value;
  onValueChange: (value: Value) => void;
  /** MenuRadioItem rows. */
  children: ReactNode;
};

/** A set of rows where one is picked. The menu stays open. */
function MenuRadioGroup<Value extends string>({
  value,
  onValueChange,
  children,
}: MenuRadioGroupProps<Value>): ReactElement {
  return (
    <BaseMenu.RadioGroup
      value={value}
      onValueChange={next => onValueChange(next as Value)}
      className={menuStyles.group.plain}
    >
      {children}
    </BaseMenu.RadioGroup>
  );
}

type MenuRadioItemProps = MenuRowProps & { value: string };

/** One option of a MenuRadioGroup. The picked one shows a check at its end. */
function MenuRadioItem({ value, disabled, ...row }: MenuRadioItemProps): ReactElement {
  return (
    <BaseMenu.RadioItem
      {...rowAttributes(row)}
      value={value}
      disabled={disabled}
      render={(props, state) => (
        <div {...props}>
          <RowContent
            {...row}
            end={
              state.checked ? (
                <span className={menuStyles.check}>
                  <Icon name="check" />
                </span>
              ) : null
            }
          />
        </div>
      )}
    />
  );
}

type MenuInfoProps = Pick<MenuRowProps, 'icon' | 'subtitle' | 'children'>;

/** A row that only says something, such as who is signed in. It can't be chosen. */
function MenuInfo(row: MenuInfoProps): ReactElement {
  return (
    <div className={menuStyles.info}>
      <RowContent {...row} />
    </div>
  );
}

type CheckedProps = MenuRowProps & {
  checked?: boolean;
  defaultChecked?: boolean;
  onCheckedChange?: (checked: boolean) => void;
};

type MenuCheckboxItemProps = CheckedProps;

/** A row with a checkbox, for a list you pick several from. The menu stays open. */
function MenuCheckboxItem({
  checked,
  defaultChecked,
  onCheckedChange,
  disabled,
  ...row
}: MenuCheckboxItemProps): ReactElement {
  return (
    <BaseMenu.CheckboxItem
      {...rowAttributes(row)}
      checked={checked}
      defaultChecked={defaultChecked}
      onCheckedChange={onCheckedChange ? next => onCheckedChange(next) : undefined}
      disabled={disabled}
      render={(props, state) => (
        <div {...props}>
          <RowContent {...row} start={<CheckboxMark checked={state.checked} />} />
        </div>
      )}
    />
  );
}

type MenuSwitchItemProps = CheckedProps;

/** A row with a switch at its end, for a setting that is on or off. The menu stays open. */
function MenuSwitchItem({
  checked,
  defaultChecked,
  onCheckedChange,
  disabled,
  ...row
}: MenuSwitchItemProps): ReactElement {
  return (
    <BaseMenu.CheckboxItem
      {...rowAttributes(row)}
      checked={checked}
      defaultChecked={defaultChecked}
      onCheckedChange={onCheckedChange ? next => onCheckedChange(next) : undefined}
      disabled={disabled}
      render={(props, state) => (
        <div {...props}>
          <RowContent {...row} end={<ToggleMark checked={state.checked} />} />
        </div>
      )}
    />
  );
}

type MenuLinkProps = {
  href?: string;
  kind?: Extract<LinkKind, 'internal' | 'external' | 'add'>;
  /** The element to render, an `a` by default. Pass a router's link here. */
  render?: BaseMenu.LinkItem.Props['render'];
  children: ReactNode;
};

/** A link in a menu, for a row that takes you somewhere else instead of doing something here. */
function MenuLink({ href, kind = 'internal', render, children }: MenuLinkProps): ReactElement {
  return (
    <BaseMenu.LinkItem href={href} render={render} className={menuStyles.linkRow}>
      <Link kind={kind} render={<span />}>
        {children}
      </Link>
    </BaseMenu.LinkItem>
  );
}

/** A line between groups of rows. */
export function MenuDivider(): ReactElement {
  return <BaseMenu.Separator className={menuStyles.divider} />;
}

export type MenuHeadActionProps = {
  icon: IconName;
  /** Names the action. It is the tooltip and the accessible name. */
  label: string;
  /** Makes the action a link that opens in a new tab, for a docs page. */
  href?: string;
  onClick?: () => void;
};

/** An icon-only action at the end of a section head. */
function MenuHeadAction({ icon, label, href, onClick }: MenuHeadActionProps): ReactElement {
  const shared = {
    'aria-label': label,
    className: menuStyles.headAction,
    onClick: onClick ? () => onClick() : undefined,
  };
  const glyph = (
    <span className={menuStyles.headActionIcon}>
      <Icon name={icon} />
    </span>
  );
  return (
    <Tooltip content={label}>
      {href === undefined ? (
        <button type="button" {...shared}>
          {glyph}
        </button>
      ) : (
        <a href={href} target="_blank" rel="noreferrer" {...shared}>
          {glyph}
        </a>
      )}
    </Tooltip>
  );
}

type HeadProps = {
  count?: ReactNode;
  /** Draws a rule from the label to the end of the row. */
  rule?: boolean;
  /** A quiet word at the end of the row, after the rule, such as what kind of section it is. */
  meta?: ReactNode;
  /** An icon-only action at the end of the row. */
  action?: MenuHeadActionProps;
};

function HeadContent({
  count,
  rule,
  meta,
  children,
}: Omit<HeadProps, 'action'> & { children: ReactNode }): ReactElement {
  return (
    <>
      <span className={menuStyles.headLead}>
        <span className={menuStyles.headLabel}>{children}</span>
        {count === undefined ? null : <Count>{count}</Count>}
      </span>
      {rule ? <span className={menuStyles.headRule} /> : null}
      {meta === undefined ? null : <span className={menuStyles.headMeta}>{meta}</span>}
    </>
  );
}

export type MenuSectionHeadProps = HeadProps & { children: ReactNode };

/** A heading over a section of a popover. In a Menu, use a `group` entry with a `label` instead. */
export function MenuSectionHead({
  count,
  rule = false,
  meta,
  action,
  children,
}: MenuSectionHeadProps): ReactElement {
  return (
    <div className={menuStyles.sectionHead}>
      <div className={menuStyles.head}>
        <HeadContent count={count} rule={rule} meta={meta}>
          {children}
        </HeadContent>
      </div>
      {action ? <MenuHeadAction {...action} /> : null}
    </div>
  );
}

type MenuGroupProps = HeadProps & {
  /** The heading over the group, which also names it for assistive technology. */
  label?: ReactNode;
  /** `highlight` sets the group on an inset band, for rows that need to stand apart. */
  tone?: 'plain' | 'highlight';
  children: ReactNode;
};

/** A section of a menu: an optional heading and its rows. */
function MenuGroup({
  label,
  count,
  rule = false,
  meta,
  action,
  tone = 'plain',
  children,
}: MenuGroupProps): ReactElement {
  return (
    <BaseMenu.Group className={menuStyles.group[tone]}>
      {label ? (
        <div className={menuStyles.sectionHead}>
          <BaseMenu.GroupLabel className={menuStyles.head}>
            <HeadContent count={count} rule={rule} meta={meta}>
              {label}
            </HeadContent>
          </BaseMenu.GroupLabel>
          {action ? <MenuHeadAction {...action} /> : null}
        </div>
      ) : null}
      {children}
    </BaseMenu.Group>
  );
}

type EntryRow = Omit<MenuRowProps, 'children' | 'type'> & {
  /** The title. */
  label: ReactNode;
  /** A quiet word at the row's end that says what kind of thing the row is, such as Target. */
  typeLabel?: ReactNode;
};

const row = <Entry extends EntryRow>({ label, typeLabel, ...rest }: Entry) => ({
  ...rest,
  type: typeLabel,
  children: label,
});

/** An action, or a link when it has `href` or `render`. An entry with no `type` is one of these. */
export type MenuItemEntry = EntryRow &
  Omit<MenuItemProps, keyof MenuRowProps | 'onClick'> & {
    type?: 'item';
    onSelect?: () => void;
  };

type CheckedEntry = EntryRow & Omit<CheckedProps, keyof MenuRowProps>;

/** A row with a checkbox, for a list you pick several from. The menu stays open. */
export type MenuCheckboxEntry = CheckedEntry & { type: 'checkbox' };

/** A row with a switch at its end, for a setting that is on or off. The menu stays open. */
export type MenuSwitchEntry = CheckedEntry & { type: 'switch' };

export type MenuRadioOption = EntryRow & { value: string };

/** A set of rows where one is picked. The menu stays open. */
export type MenuRadioEntry = {
  type: 'radio';
  /** A heading over the options. */
  label?: ReactNode;
  value: string;
  // Written as a method so a handler that takes a narrower value than `string` still fits.
  onValueChange(value: string): void;
  options: readonly MenuRadioOption[];
};

/** A row that opens another menu beside it. */
export type MenuSubmenuEntry = Pick<MenuRowProps, 'icon' | 'subtitle' | 'disabled'> & {
  type: 'submenu';
  label: ReactNode;
  items: MenuItems;
};

/**
 * A row that opens a panel beside it, for a short form such as a name and where to save it. The
 * menu stays open while the panel is; closing the panel closes both.
 */
export type MenuPanelEntry = Pick<MenuRowProps, 'icon' | 'subtitle' | 'disabled'> & {
  type: 'panel';
  label: string;
  content: ReactNode;
};

function MenuPanelRow({ label, content, disabled, ...row }: Omit<MenuPanelEntry, 'type'>) {
  const anchor = useRef<HTMLDivElement>(null);
  const [open, setOpen] = useState(false);
  const menu = useContext(PanelContext);
  const change = (next: boolean) => {
    menu.hold(next);
    setOpen(next);
    if (!next) menu.close();
  };
  return (
    <>
      <BaseMenu.Item
        ref={anchor}
        {...rowAttributes({})}
        closeOnClick={false}
        disabled={disabled}
        onClick={() => change(true)}
        {...(open ? { 'data-popup-open': '' } : {})}
      >
        <RowContent
          {...row}
          end={
            <span className={menuStyles.trailing}>
              <Icon name="caret-right" />
            </span>
          }
        >
          {label}
        </RowContent>
      </BaseMenu.Item>
      <Popover
        label={label}
        side="right"
        align="start"
        anchor={anchor}
        open={open}
        onOpenChange={change}
      >
        {/* Keys typed in the panel would otherwise reach the menu's typeahead. */}
        <div onKeyDown={event => event.stopPropagation()}>{content}</div>
      </Popover>
    </>
  );
}

/** A section: an optional heading and its rows. */
export type MenuGroupEntry = Omit<MenuGroupProps, 'children'> & {
  type: 'group';
  items: MenuItems;
};

/** A line between groups of rows. */
export type MenuDividerEntry = { type: 'divider' };

/** A row that only says something, such as who is signed in. It can't be chosen. */
export type MenuInfoEntry = Pick<MenuRowProps, 'icon' | 'subtitle'> & {
  type: 'info';
  label: ReactNode;
};

/** A link that takes you somewhere else instead of doing something here. */
export type MenuLinkEntry = Omit<MenuLinkProps, 'children'> & { type: 'link'; label: ReactNode };

export type MenuEntry =
  | MenuItemEntry
  | MenuCheckboxEntry
  | MenuSwitchEntry
  | MenuRadioEntry
  | MenuSubmenuEntry
  | MenuPanelEntry
  | MenuGroupEntry
  | MenuDividerEntry
  | MenuInfoEntry
  | MenuLinkEntry;

/** A menu's rows. An entry that is `false`, `null` or `undefined` is skipped, for a row that depends on a condition. */
export type MenuItems = readonly (MenuEntry | false | null | undefined)[];

function Entry({ entry }: { entry: MenuEntry }): ReactElement {
  switch (entry.type) {
    case 'checkbox': {
      const { type: _, ...rest } = entry;
      return <MenuCheckboxItem {...row(rest)} />;
    }
    case 'switch': {
      const { type: _, ...rest } = entry;
      return <MenuSwitchItem {...row(rest)} />;
    }
    case 'radio': {
      const options = (
        <MenuRadioGroup value={entry.value} onValueChange={value => entry.onValueChange(value)}>
          {entry.options.map(option => (
            <MenuRadioItem key={option.value} {...row(option)} />
          ))}
        </MenuRadioGroup>
      );
      return entry.label ? <MenuGroup label={entry.label}>{options}</MenuGroup> : options;
    }
    case 'submenu': {
      const { type: _, items, ...rest } = entry;
      return (
        <MenuSubmenu {...rest}>
          <MenuEntries items={items} />
        </MenuSubmenu>
      );
    }
    case 'group': {
      const { type: _, items, ...rest } = entry;
      return (
        <MenuGroup {...rest}>
          <MenuEntries items={items} />
        </MenuGroup>
      );
    }
    case 'panel': {
      const { type: _, ...rest } = entry;
      return <MenuPanelRow {...rest} />;
    }
    case 'divider':
      return <MenuDivider />;
    case 'info': {
      const { type: _, label, ...rest } = entry;
      return <MenuInfo {...rest}>{label}</MenuInfo>;
    }
    case 'link': {
      const { type: _, label, ...rest } = entry;
      return <MenuLink {...rest}>{label}</MenuLink>;
    }
    default: {
      const { type: _, onSelect, ...rest } = entry;
      return <MenuItem {...row(rest)} onClick={onSelect} />;
    }
  }
}

/** Draws a list of entries as menu rows. Entries keep their place, so their index is their key. */
function MenuEntries({ items }: { items: MenuItems }): ReactElement {
  return <>{items.map((entry, index) => (entry ? <Entry key={index} entry={entry} /> : null))}</>;
}
