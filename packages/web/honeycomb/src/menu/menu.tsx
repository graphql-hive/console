import { createContext, useContext, useState, type ReactElement, type ReactNode } from 'react';
import { Menu as BaseMenu } from '@base-ui/react/menu';
import { space } from '@graphql-hive/design-tokens';
import { CheckboxMark } from '../checkbox/checkbox-mark';
import { Count } from '../count/count';
import { Icon, type IconName } from '../icon/icon';
import { KeyCombo } from '../kbd/kbd';
import { Link, type LinkKind } from '../link/link';
import type { StatusProps } from '../status/status';
import { Tag } from '../tag/tag';
import { ToggleMark } from '../toggle/toggle-mark';
import { Tooltip } from '../tooltip/tooltip';
import * as floating from '../floating/floating.css';
import * as statusStyles from '../status/status.css';
import * as styles from './menu.css';

// Whether the menu is being driven by the keyboard. Submenus read it for their own popup.
const KeyboardContext = createContext(false);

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
  /** Where focus goes when the menu closes, the trigger by default. */
  finalFocus?: BaseMenu.Popup.Props['finalFocus'];
  /** The rows, top to bottom. */
  items?: MenuItems;
  /** Rows as elements. `items` replaces this. */
  children?: ReactNode;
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
  finalFocus,
  items,
  children,
}: MenuProps): ReactElement {
  // Hover and keyboard focus look different, and CSS can't tell them apart on a focused row.
  const [keyboard, setKeyboard] = useState(false);

  return (
    <BaseMenu.Root
      open={open}
      defaultOpen={defaultOpen}
      onOpenChange={(next, details) => {
        if (next) {
          setKeyboard('key' in details.event || (details.event as MouseEvent).detail === 0);
        }
        onOpenChange?.(next);
      }}
    >
      <BaseMenu.Trigger render={trigger} />
      <BaseMenu.Portal>
        <BaseMenu.Positioner
          side={side}
          align={align}
          sideOffset={sideOffset}
          className={floating.positioner}
        >
          <BaseMenu.Popup
            className={[floating.floating({ kind: 'menu' }), styles.list, wide && styles.wide]
              .filter(Boolean)
              .join(' ')}
            finalFocus={finalFocus}
            onKeyDownCapture={() => setKeyboard(true)}
            onPointerMove={() => setKeyboard(false)}
            {...(keyboard ? { 'data-keyboard': '' } : {})}
          >
            <KeyboardContext.Provider value={keyboard}>
              {items ? <MenuEntries items={items} /> : children}
            </KeyboardContext.Provider>
          </BaseMenu.Popup>
        </BaseMenu.Positioner>
      </BaseMenu.Portal>
    </BaseMenu.Root>
  );
}

export type RowProps = {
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

type RowSlots = RowProps & { start?: ReactNode; end?: ReactNode };

export function rowAttributes({ indent, unseen }: Pick<RowProps, 'indent' | 'unseen'>) {
  return {
    className: styles.row,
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
        <span className={styles.lead}>
          <Icon name={icon} />
        </span>
      ) : null}
      <span className={styles.text}>
        <span className={styles.titleRow}>
          <span className={styles.title}>{children}</span>
          {badge ? <Tag>{badge}</Tag> : null}
        </span>
        {subtitle ? <span className={styles.subtitle}>{subtitle}</span> : null}
      </span>
      {status ? (
        <span className={statusStyles.dot[status.tone]} role="img" aria-label={status.label} />
      ) : null}
      {type ? <span className={styles.type}>{type}</span> : null}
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

export type MenuItemProps = RowProps & {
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
        <span className={styles.check}>
          <Icon name="check" />
        </span>
      ) : null}
      {trailingIcon ? (
        <span className={styles.trailing}>
          <Icon name={trailingIcon} />
        </span>
      ) : null}
      {actions ? (
        <span className={styles.actions} data-count={actions.length}>
          {actions.map((action, index) => (
            <button
              key={action.label}
              type="button"
              tabIndex={-1}
              aria-label={action.label}
              className={styles.action}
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
export function MenuItem({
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

  if (href !== undefined || render) {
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

export type MenuSubmenuProps = Pick<RowProps, 'icon' | 'subtitle' | 'disabled'> & {
  /** The title of the row that opens the submenu. */
  label: ReactNode;
  /** The rows of the submenu. */
  children: ReactNode;
};

/** A row that opens another menu beside it, on hover, on click and with the Right arrow key. */
export function MenuSubmenu({ label, disabled, children, ...row }: MenuSubmenuProps): ReactElement {
  const keyboard = useContext(KeyboardContext);
  return (
    <BaseMenu.SubmenuRoot disabled={disabled}>
      <BaseMenu.SubmenuTrigger {...rowAttributes({})}>
        <RowContent
          {...row}
          end={
            <span className={styles.trailing}>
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
          className={floating.positioner}
        >
          <BaseMenu.Popup
            className={`${floating.floating({ kind: 'menu' })} ${styles.submenu}`}
            {...(keyboard ? { 'data-keyboard': '' } : {})}
          >
            {children}
          </BaseMenu.Popup>
        </BaseMenu.Positioner>
      </BaseMenu.Portal>
    </BaseMenu.SubmenuRoot>
  );
}

export type MenuRadioGroupProps<Value extends string> = {
  value: Value;
  onValueChange: (value: Value) => void;
  /** MenuRadioItem rows. */
  children: ReactNode;
};

/** A set of rows where one is picked. The menu stays open. */
export function MenuRadioGroup<Value extends string>({
  value,
  onValueChange,
  children,
}: MenuRadioGroupProps<Value>): ReactElement {
  return (
    <BaseMenu.RadioGroup
      value={value}
      onValueChange={next => onValueChange(next as Value)}
      className={styles.group.plain}
    >
      {children}
    </BaseMenu.RadioGroup>
  );
}

export type MenuRadioItemProps = RowProps & { value: string };

/** One option of a MenuRadioGroup. The picked one shows a check at its end. */
export function MenuRadioItem({ value, disabled, ...row }: MenuRadioItemProps): ReactElement {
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
                <span className={styles.check}>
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

export type MenuInfoProps = Pick<RowProps, 'icon' | 'subtitle' | 'children'>;

/** A row that only says something, such as who is signed in. It can't be chosen. */
export function MenuInfo(row: MenuInfoProps): ReactElement {
  return (
    <div className={styles.info}>
      <RowContent {...row} />
    </div>
  );
}

type CheckedProps = RowProps & {
  checked?: boolean;
  defaultChecked?: boolean;
  onCheckedChange?: (checked: boolean) => void;
};

export type MenuCheckboxItemProps = CheckedProps;

/** A row with a checkbox, for a list you pick several from. The menu stays open. */
export function MenuCheckboxItem({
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

export type MenuSwitchItemProps = CheckedProps;

/** A row with a switch at its end, for a setting that is on or off. The menu stays open. */
export function MenuSwitchItem({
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

export type MenuLinkProps = {
  href?: string;
  kind?: Extract<LinkKind, 'internal' | 'external' | 'add'>;
  /** The element to render, an `a` by default. Pass a router's link here. */
  render?: BaseMenu.LinkItem.Props['render'];
  children: ReactNode;
};

/** A link in a menu, for a row that takes you somewhere else instead of doing something here. */
export function MenuLink({
  href,
  kind = 'internal',
  render,
  children,
}: MenuLinkProps): ReactElement {
  return (
    <BaseMenu.LinkItem href={href} render={render} className={styles.linkRow}>
      <Link kind={kind} render={<span />}>
        {children}
      </Link>
    </BaseMenu.LinkItem>
  );
}

/** A line between groups of rows. */
export function MenuDivider(): ReactElement {
  return <BaseMenu.Separator className={styles.divider} />;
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
export function MenuHeadAction({ icon, label, href, onClick }: MenuHeadActionProps): ReactElement {
  const shared = {
    'aria-label': label,
    className: styles.headAction,
    onClick: onClick ? () => onClick() : undefined,
  };
  const glyph = (
    <span className={styles.headActionIcon}>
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
  /** A MenuHeadAction at the end of the row. */
  action?: ReactNode;
};

function HeadContent({
  count,
  rule,
  children,
}: Omit<HeadProps, 'action'> & { children: ReactNode }): ReactElement {
  return (
    <>
      <span className={styles.headLead}>
        <span className={styles.headLabel}>{children}</span>
        {count === undefined ? null : <Count>{count}</Count>}
      </span>
      {rule ? <span className={styles.headRule} /> : null}
    </>
  );
}

export type MenuSectionHeadProps = HeadProps & { children: ReactNode };

/** A heading over a section of a popover. In a Menu, give MenuGroup a `label` instead. */
export function MenuSectionHead({
  count,
  rule = false,
  action,
  children,
}: MenuSectionHeadProps): ReactElement {
  return (
    <div className={styles.sectionHead}>
      <div className={styles.head}>
        <HeadContent count={count} rule={rule}>
          {children}
        </HeadContent>
      </div>
      {action}
    </div>
  );
}

export type MenuGroupProps = HeadProps & {
  /** The heading over the group, which also names it for assistive technology. */
  label?: ReactNode;
  /** `highlight` sets the group on an inset band, for rows that need to stand apart. */
  tone?: 'plain' | 'highlight';
  children: ReactNode;
};

/** A section of a menu: an optional heading and its rows. */
export function MenuGroup({
  label,
  count,
  rule = false,
  action,
  tone = 'plain',
  children,
}: MenuGroupProps): ReactElement {
  return (
    <BaseMenu.Group className={styles.group[tone]}>
      {label ? (
        <div className={styles.sectionHead}>
          <BaseMenu.GroupLabel className={styles.head}>
            <HeadContent count={count} rule={rule}>
              {label}
            </HeadContent>
          </BaseMenu.GroupLabel>
          {action}
        </div>
      ) : null}
      {children}
    </BaseMenu.Group>
  );
}

type EntryRow = Omit<RowProps, 'children' | 'type'> & {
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
  Omit<MenuItemProps, keyof RowProps | 'onClick'> & {
    type?: 'item';
    onSelect?: () => void;
  };

type CheckedEntry = EntryRow & Omit<CheckedProps, keyof RowProps>;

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
export type MenuSubmenuEntry = Pick<RowProps, 'icon' | 'subtitle' | 'disabled'> & {
  type: 'submenu';
  label: ReactNode;
  items: MenuItems;
};

/** A section: an optional heading and its rows. */
export type MenuGroupEntry = Pick<MenuGroupProps, 'label' | 'count' | 'rule' | 'tone'> & {
  type: 'group';
  /** An icon-only action at the end of the heading. */
  action?: MenuHeadActionProps;
  items: MenuItems;
};

/** A line between groups of rows. */
export type MenuDividerEntry = { type: 'divider' };

/** A row that only says something, such as who is signed in. It can't be chosen. */
export type MenuInfoEntry = Pick<RowProps, 'icon' | 'subtitle'> & {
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
      const { type: _, items, action, ...rest } = entry;
      return (
        <MenuGroup {...rest} action={action ? <MenuHeadAction {...action} /> : undefined}>
          <MenuEntries items={items} />
        </MenuGroup>
      );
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
export function MenuEntries({ items }: { items: MenuItems }): ReactElement {
  return <>{items.map((entry, index) => (entry ? <Entry key={index} entry={entry} /> : null))}</>;
}
