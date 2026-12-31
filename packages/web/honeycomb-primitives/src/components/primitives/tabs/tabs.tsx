import {
  cloneElement,
  useEffect,
  useId,
  useRef,
  useState,
  type ReactElement,
  type ReactNode,
} from 'react';
import { Tabs as BaseTabs } from '@base-ui/react/tabs';
import { Menu, type MenuItems } from '../../floating/menu/menu';
import { Popover } from '../../floating/popover/popover';
import { Tooltip } from '../../floating/tooltip/tooltip';
import { Icon, type IconName } from '../../foundations/icon/icon';
import { Row } from '../../layouts/row/row';
import { Stack } from '../../layouts/stack/stack';
import { Button } from '../button/button';
import { Count } from '../count/count';
import { Input } from '../input/input';
import { useInlineRename } from '../input/use-inline-rename';
import { segmentStyles } from '../segmented-control/segment.css';
import { tabsStyles } from './tabs.css';

export type TabEntry = {
  value: string;
  label: ReactNode;
  disabled?: boolean;
  /** A 16px icon before the label, in the label's color. An `icon` tab needs one. */
  icon?: IconName;
  /** A number shown after the label. */
  count?: ReactNode;
  /** What the tab shows. Leave it out for a tab that is a route and goes to its own page. */
  content?: ReactNode;
  /** Makes the tab a link, for a tab that is a route. */
  href?: string;
  /** The element to render for a link tab, an `a` by default. Pass a router's link here. */
  render?: ReactElement<Record<string, unknown>>;
  /** `document` only: a dot after the label for changes that are not saved, named by `label`. */
  unsaved?: { label: string };
  /**
   * `document` only: an x that closes the tab, shown on the active tab and on hover. With
   * `confirm` the x first asks under the tab, for a document whose changes would be lost.
   */
  close?: { label: string; onClick: () => void; confirm?: TabCloseConfirm };
  /**
   * `document` only: lets the tab be renamed in place, by a double click or F2. `label` names the
   * field and `value` is the text it starts with. `onRename` gets the trimmed text, which is empty
   * when the name was cleared.
   */
  rename?: { label: string; value: string; onRename: (name: string) => void };
};

export type TabCloseConfirm = {
  /** What would be lost: "productPage has unsaved changes". */
  title: ReactNode;
  body?: ReactNode;
  /** The label of the button that keeps the tab open. */
  cancel: string;
  /** The label of the button that closes the tab, which calls the close's `onClick`. */
  discard: string;
  /** A third button that saves first. Its `onClick` does the saving and the closing. */
  save?: { label: string; onClick: () => void };
};

// The tab's label becomes the link's content.
const anchor = (href: string | undefined) =>
  // oxlint-disable-next-line jsx-a11y/anchor-has-content
  href === undefined ? undefined : <a href={href} />;

export type TabsProps = Omit<BaseTabs.Root.Props, 'className' | 'style' | 'render' | 'children'> & {
  /** The tabs, in order. Each carries its label and what it shows. */
  tabs: readonly TabEntry[];
  /**
   * `underline` sits on a divider across the page; `track` is the segmented look; `document` is one
   * tab per open document, joined to the surface under it; `icon` shows every tab as an icon and
   * only the active tab's label, for many views in a narrow pane.
   */
  variant?: 'underline' | 'track' | 'document' | 'icon';
  /** Only the track has sizes: `sm` is for filters and rows of page controls. */
  size?: 'md' | 'sm';
  /** Names the set of tabs for assistive technology when no visible heading does. */
  'aria-label'?: string;
  /** `document` only: a plus after the tabs that opens a new document. */
  add?: { label: string; onClick: () => void };
  /** `document` only: every document as menu rows, behind a button shown when the tabs do not fit. */
  all?: { label: string; items: MenuItems };
  /**
   * `document` only: a button before the tabs that names the open document and opens a way to find
   * another, such as a list of saved operations.
   */
  picker?: TabsPicker;
};

export type TabsPicker = {
  /** What the button says: "Operations". It does not change with the open document. */
  label: string;
  /** What the button opens. */
  content: ReactNode;
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
};

type TabsItemProps = TabEntry & { track: boolean; size: NonNullable<TabsProps['size']> };

function TabsItem({
  track,
  size,
  value,
  label,
  disabled,
  icon,
  count,
  href,
  render,
}: TabsItemProps): ReactElement {
  const link = render ? cloneElement(render, href === undefined ? {} : { href }) : anchor(href);
  return (
    <BaseTabs.Tab
      value={value}
      disabled={disabled}
      {...(link ? { render: link, nativeButton: false } : {})}
      className={track ? segmentStyles.segment({ size, iconOnly: false }) : tabsStyles.underlineTab}
    >
      {icon ? <Icon name={icon} /> : null}
      {label}
      {count === undefined ? null : <Count tone="accent">{count}</Count>}
    </BaseTabs.Tab>
  );
}

type DocumentRenameFieldProps = {
  label: string;
  value: string;
  /** Called once, with the text to keep or with nothing when the edit was given up. */
  onDone: (name: string | undefined) => void;
};

function DocumentRenameField({ label, value, onDone }: DocumentRenameFieldProps): ReactElement {
  const [text, setText] = useState(value);
  const keys = useInlineRename(onDone);

  return (
    <span className={tabsStyles.documentRename}>
      <Input
        size="sm"
        aria-label={label}
        autoComplete="off"
        spellCheck={false}
        // eslint-disable-next-line jsx-a11y/no-autofocus
        autoFocus
        value={text}
        onChange={event => setText(event.target.value)}
        onFocus={event => event.target.select()}
        {...keys}
      />
    </span>
  );
}

function DocumentTabsItem({
  id,
  value,
  label,
  disabled,
  unsaved,
  close,
  rename,
}: TabEntry & { id: string }): ReactElement {
  const [editing, setEditing] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const item = useRef<HTMLDivElement | null>(null);
  const tab = useRef<HTMLElement | null>(null);
  const refocus = useRef(false);

  useEffect(() => {
    if (!editing && refocus.current) {
      refocus.current = false;
      tab.current?.focus();
    }
  }, [editing]);

  const canRename = rename !== undefined && !disabled;
  const confirm = close?.confirm;
  const closeButton = close ? (
    <Button
      iconOnly
      variant="ghost"
      size="xs"
      icon="x"
      label={close.label}
      disabled={disabled}
      onClick={confirm ? undefined : close.onClick}
    />
  ) : null;

  return (
    <div
      ref={item}
      className={tabsStyles.documentItem}
      data-confirming={confirming ? '' : undefined}
    >
      {editing && rename ? (
        <DocumentRenameField
          label={rename.label}
          value={rename.value}
          onDone={name => {
            refocus.current = true;
            setEditing(false);
            if (name !== undefined && name !== rename.value) {
              rename.onRename(name);
            }
          }}
        />
      ) : null}
      <BaseTabs.Tab
        ref={tab}
        id={id}
        value={value}
        disabled={disabled}
        className={editing ? tabsStyles.documentTabEditing : tabsStyles.documentTab}
        onDoubleClick={canRename ? () => setEditing(true) : undefined}
        onKeyDown={event => {
          if (event.key === 'F2' && canRename) {
            setEditing(true);
          } else if ((event.key === 'Delete' || event.key === 'Backspace') && close && !disabled) {
            event.preventDefault();
            if (confirm) {
              setConfirming(true);
            } else {
              close.onClick();
            }
          }
        }}
      >
        {label}
        {unsaved ? (
          <span role="img" aria-label={unsaved.label} className={tabsStyles.unsaved} />
        ) : null}
      </BaseTabs.Tab>
      {close && !editing ? (
        <span className={tabsStyles.documentClose}>
          <span className={tabsStyles.documentCloseButton}>
            {confirm && closeButton ? (
              <Popover
                label={close.label}
                anchor={item}
                open={confirming}
                onOpenChange={setConfirming}
                trigger={closeButton}
              >
                <div className={tabsStyles.closeConfirm}>
                  <div className={tabsStyles.closeConfirmTitle}>{confirm.title}</div>
                  {confirm.body ? (
                    <div className={tabsStyles.closeConfirmBody}>{confirm.body}</div>
                  ) : null}
                  <div className={tabsStyles.closeConfirmActions}>
                    <Button variant="secondary" size="sm" onClick={() => setConfirming(false)}>
                      {confirm.cancel}
                    </Button>
                    <Button
                      variant="secondary"
                      size="sm"
                      onClick={() => {
                        setConfirming(false);
                        close.onClick();
                      }}
                    >
                      {confirm.discard}
                    </Button>
                    {confirm.save ? (
                      <Button
                        variant="primary"
                        size="sm"
                        onClick={() => {
                          setConfirming(false);
                          confirm.save?.onClick();
                        }}
                      >
                        {confirm.save.label}
                      </Button>
                    ) : null}
                  </div>
                </div>
              </Popover>
            ) : (
              closeButton
            )}
          </span>
        </span>
      ) : null}
    </div>
  );
}

function IconTabsItem({ value, label, disabled, icon }: TabEntry): ReactElement {
  return (
    <BaseTabs.Tab
      value={value}
      disabled={disabled}
      className={tabsStyles.iconTab}
      render={(props, state) => (
        <Tooltip content={label} disabled={state.active}>
          <button {...props} />
        </Tooltip>
      )}
    >
      {icon ? <Icon name={icon} /> : null}
      <span className={tabsStyles.iconLabel}>
        <span className={tabsStyles.iconLabelText}>{label}</span>
      </span>
    </BaseTabs.Tab>
  );
}

type DocumentTabsProps = Omit<TabsProps, 'variant' | 'size'>;

function DocumentTabs({
  tabs,
  'aria-label': label,
  add,
  all,
  picker,
  ...rest
}: DocumentTabsProps): ReactElement {
  const list = useRef<HTMLDivElement | null>(null);
  const [overflowing, setOverflowing] = useState(false);
  const base = useId();
  // From the tab's value, so an id stays with its tab when the tabs are reordered or one closes.
  const ids = tabs.map(tab => `${base}-${tab.value}`);

  useEffect(() => {
    const element = list.current;
    if (!element) {
      return;
    }
    const measure = () => setOverflowing(element.scrollWidth > element.clientWidth + 1);
    const resizes = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(measure);
    resizes?.observe(element);
    return () => resizes?.disconnect();
  }, []);

  // A renamed, added or closed tab changes what fits without resizing the list.
  useEffect(() => {
    const element = list.current;
    if (element) {
      setOverflowing(element.scrollWidth > element.clientWidth + 1);
    }
  }, [tabs]);

  useEffect(() => {
    const active = list.current?.querySelector('[data-active]');
    active?.scrollIntoView?.({ block: 'nearest', inline: 'nearest' });
  }, [rest.value, tabs.length]);

  // A tab closed from its own x takes the focus out of the page with it. The tab that is shown
  // in its place gets it, so the keyboard stays in the strip.
  const count = useRef(tabs.length);
  useEffect(() => {
    const closed = tabs.length < count.current;
    count.current = tabs.length;
    if (closed && document.activeElement === document.body) {
      list.current?.querySelector<HTMLElement>('[role="tab"][data-active]')?.focus();
    }
  }, [tabs.length]);

  return (
    <BaseTabs.Root {...rest} className={tabsStyles.documentRoot}>
      <div className={tabsStyles.documentStrip}>
        {picker ? (
          <Popover
            kind="panel"
            label={picker.label}
            open={picker.open}
            onOpenChange={picker.onOpenChange}
            trigger={
              <button type="button" className={tabsStyles.documentPicker}>
                <span className={tabsStyles.documentPickerTitle}>{picker.label}</span>
                <Icon name="caret-down" size={16} />
              </button>
            }
          >
            {picker.content}
          </Popover>
        ) : null}
        <div className={tabsStyles.documentScroll}>
          {/* A tab list may hold only tabs, and each item here also holds a close button and a
              rename field. So this empty element is the tab list and owns the tabs alone. */}
          <span
            role="tablist"
            aria-label={label}
            aria-owns={ids.join(' ')}
            className={tabsStyles.documentOwner}
          />
          <BaseTabs.List ref={list} role="presentation" className={tabsStyles.documentList}>
            {tabs.map((tab, index) => (
              <DocumentTabsItem key={tab.value} id={ids[index] ?? ''} {...tab} />
            ))}
          </BaseTabs.List>
          {overflowing ? <span className={tabsStyles.documentFade} /> : null}
        </div>
        {add ? (
          <Button
            iconOnly
            variant="ghost"
            size="xs"
            icon="plus"
            label={add.label}
            onClick={add.onClick}
          />
        ) : null}
        {all && overflowing ? (
          <Menu
            align="end"
            items={all.items}
            trigger={
              <Button iconOnly variant="ghost" size="xs" icon="caret-down" label={all.label} />
            }
          />
        ) : null}
      </div>
      {tabs.map(tab => (
        <TabsPanel key={tab.value} {...tab} />
      ))}
    </BaseTabs.Root>
  );
}

function IconTabs({ tabs, 'aria-label': label, ...rest }: DocumentTabsProps): ReactElement {
  return (
    <Stack gap={4} render={<BaseTabs.Root {...rest} />}>
      <Row gap={3.5} render={<BaseTabs.List aria-label={label} />}>
        {tabs.map(tab => (
          <IconTabsItem key={tab.value} {...tab} />
        ))}
      </Row>
      {tabs.map(tab => (
        <TabsPanel key={tab.value} {...tab} />
      ))}
    </Stack>
  );
}

function TabsPanel({ value, content }: TabEntry): ReactElement | null {
  return content === undefined ? null : (
    <BaseTabs.Panel value={value} className={tabsStyles.panel}>
      {content}
    </BaseTabs.Panel>
  );
}

/** Switches which view is shown: a row of tabs, and under it what the picked tab shows. */
export function Tabs({
  tabs,
  variant = 'underline',
  size = 'md',
  'aria-label': label,
  add,
  all,
  ...rest
}: TabsProps): ReactElement {
  if (variant === 'document') {
    return <DocumentTabs tabs={tabs} aria-label={label} add={add} all={all} {...rest} />;
  }
  if (variant === 'icon') {
    return <IconTabs tabs={tabs} aria-label={label} {...rest} />;
  }
  const track = variant === 'track';

  return (
    <Stack gap={4} render={<BaseTabs.Root {...rest} />}>
      <BaseTabs.List
        aria-label={label}
        className={track ? segmentStyles.track() : tabsStyles.underlineList}
      >
        {tabs.map(tab => (
          <TabsItem key={tab.value} track={track} size={size} {...tab} />
        ))}
        <BaseTabs.Indicator className={track ? segmentStyles.thumb : tabsStyles.underlineBar} />
      </BaseTabs.List>
      {tabs.map(tab => (
        <TabsPanel key={tab.value} {...tab} />
      ))}
    </Stack>
  );
}
