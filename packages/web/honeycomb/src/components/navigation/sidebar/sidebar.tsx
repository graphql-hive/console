import {
  useEffect,
  useRef,
  useState,
  type KeyboardEvent,
  type MouseEvent,
  type ReactElement,
} from 'react';
import { Popover as BasePopover } from '@base-ui/react/popover';
import type { useRender } from '@base-ui/react/use-render';
import { space } from '@graphql-hive/design-tokens';
import {
  Button,
  MenuSectionHead,
  Stack,
  Tooltip,
  type IconName,
} from '@graphql-hive/honeycomb-primitives';
import { floatingStyles } from '@graphql-hive/honeycomb-primitives/components/floating/floating/floating.css';
import { inert } from '@graphql-hive/honeycomb-primitives/inert';
import { Scroller } from '@graphql-hive/honeycomb-primitives/scroller';
import { isPlainShortcut, useShortcut } from '../../../hooks/use-shortcut';
import { SidebarItem, SidebarPageItem } from './sidebar-item';
import { sidebarStyles } from './sidebar.css';

type Destination = {
  label: string;
  href?: string;
  /** The page the person is on. */
  current?: boolean;
  /** The element to render for the link, an `a` by default. Pass a router's link here. */
  render?: useRender.RenderProp;
  onClick?: (event: MouseEvent<HTMLElement>) => void;
};

export type SidebarPage = Destination;

export type SidebarEntry = Destination & {
  icon: IconName;
  shortcutKey?: string;
  /** Pages of this section. They show while the item or one of them is current. */
  pages?: readonly SidebarPage[];
};

export type SidebarLabels = {
  /** The collapse control while the sidebar is open, such as "Collapse sidebar". */
  collapse: string;
  /** The same control while it is collapsed, such as "Expand sidebar". */
  expand: string;
};

export type SidebarProps = {
  /** Names the navigation for assistive technology, such as "Target". */
  label: string;
  /** The first item is the place's home. */
  items: readonly SidebarEntry[];
  /** Items kept at the bottom under a divider, such as Settings. */
  footerItems?: readonly SidebarEntry[];
  /** Shows the rail of icons. A section's pages then open in a flyout beside it. */
  collapsed?: boolean;
  /** The keys that collapse and expand the sidebar, shown in the control's tip. */
  collapseKeys?: readonly string[];
} & (
  | { onCollapsedChange?: undefined; labels?: undefined }
  | {
      /** Adds the control that collapses and expands the sidebar. */
      onCollapsedChange: (collapsed: boolean) => void;
      /** The wording of that control. */
      labels: SidebarLabels;
    }
);

type EntryProps = { entry: SidebarEntry; collapsed: boolean; footer?: boolean };

/**
 * A section that has pages, with the pages beside its icon in the collapsed rail. The item stays a
 * link, so the flyout is opened by hover and by keyboard focus instead of by a trigger: Right arrow
 * moves into it, Left arrow and Escape move back. The same item is drawn when the sidebar is
 * expanded, with the flyout off, so collapsing animates the row it already has.
 */
function Flyout({ entry, collapsed, footer = false }: EntryProps): ReactElement {
  const { pages = [], label, current, ...item } = entry;
  const [shown, setShown] = useState(false);
  const open = collapsed && shown;
  const anchor = useRef<HTMLElement>(null);
  const popup = useRef<HTMLDivElement>(null);
  const timer = useRef<number>(undefined);
  const pageIsCurrent = pages.some(page => page.current);

  const schedule = (next: boolean, delay: number) => {
    window.clearTimeout(timer.current);
    if (collapsed || !next) {
      timer.current = window.setTimeout(() => setShown(next), delay);
    }
  };
  useEffect(() => () => window.clearTimeout(timer.current), []);

  const links = () => [...(popup.current?.querySelectorAll<HTMLElement>('a') ?? [])];
  const focusInside = () => {
    const all = links();
    (all.find(link => link.hasAttribute('aria-current')) ?? all[0])?.focus();
  };
  const leftBoth = (next: EventTarget | null) =>
    !(next instanceof Node) || (!popup.current?.contains(next) && !anchor.current?.contains(next));

  return (
    <BasePopover.Root
      open={open}
      onOpenChange={next => {
        window.clearTimeout(timer.current);
        setShown(next);
      }}
    >
      <SidebarItem
        {...item}
        ref={anchor}
        collapsed={collapsed}
        current={pageIsCurrent ? 'section' : current}
        {...(collapsed ? { 'aria-haspopup': 'true' as const, 'aria-expanded': open } : {})}
        onPointerEnter={() => schedule(true, 100)}
        onPointerLeave={() => schedule(false, 150)}
        onFocus={event => {
          if (event.currentTarget.matches(':focus-visible')) {
            schedule(true, 0);
          }
        }}
        onBlur={event => {
          if (leftBoth(event.relatedTarget)) {
            schedule(false, 0);
          }
        }}
        onKeyDown={event => {
          if (collapsed && event.key === 'ArrowRight') {
            event.preventDefault();
            window.clearTimeout(timer.current);
            setShown(true);
            requestAnimationFrame(focusInside);
          }
        }}
      >
        {label}
      </SidebarItem>
      <BasePopover.Portal>
        <BasePopover.Positioner
          anchor={anchor}
          side="right"
          align={footer ? 'end' : 'start'}
          sideOffset={space[2]}
          className={floatingStyles.positioner}
        >
          <BasePopover.Popup
            ref={popup}
            aria-label={label}
            initialFocus={false}
            finalFocus={false}
            className={`${floatingStyles.floating({ kind: 'menu' })} ${sidebarStyles.flyout}`}
            onPointerEnter={() => schedule(true, 0)}
            onPointerLeave={() => schedule(false, 150)}
            onBlur={event => {
              if (leftBoth(event.relatedTarget)) {
                schedule(false, 0);
              }
            }}
            onKeyDown={event => {
              const all = links();
              const index = all.indexOf(document.activeElement as HTMLElement);
              if (event.key === 'ArrowLeft' || event.key === 'Escape') {
                event.preventDefault();
                event.stopPropagation();
                anchor.current?.focus();
              } else if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
                event.preventDefault();
                all[index + (event.key === 'ArrowDown' ? 1 : -1)]?.focus();
              }
            }}
          >
            <MenuSectionHead>{label}</MenuSectionHead>
            {pages.map(({ label: pageLabel, ...page }) => (
              <SidebarPageItem
                key={pageLabel}
                {...page}
                flyout
                onClick={event => {
                  page.onClick?.(event);
                  setShown(false);
                }}
              >
                {pageLabel}
              </SidebarPageItem>
            ))}
          </BasePopover.Popup>
        </BasePopover.Positioner>
      </BasePopover.Portal>
    </BasePopover.Root>
  );
}

function Entry({ entry, collapsed, footer }: EntryProps): ReactElement {
  const { pages, label, current, ...item } = entry;
  const hasPages = !!pages && pages.length > 0;
  const pageIsCurrent = pages?.some(page => page.current) ?? false;
  const open = !collapsed && (!!current || pageIsCurrent);

  return (
    <li className={sidebarStyles.entry}>
      {hasPages ? (
        <Flyout entry={entry} collapsed={collapsed} footer={footer} />
      ) : (
        <Tooltip
          content={label}
          keys={item.shortcutKey ? [item.shortcutKey] : undefined}
          side="right"
          disabled={!collapsed}
        >
          <SidebarItem
            {...item}
            collapsed={collapsed}
            current={pageIsCurrent ? 'section' : current}
          >
            {label}
          </SidebarItem>
        </Tooltip>
      )}
      {hasPages ? (
        <div
          className={sidebarStyles.pagesWrap}
          {...(open ? { 'data-open': '' } : {})}
          {...inert(!open)}
        >
          <div className={sidebarStyles.pagesClip}>
            <ul className={sidebarStyles.pages}>
              {pages.map(({ label: pageLabel, ...page }) => (
                <li key={pageLabel} className={sidebarStyles.entry}>
                  <SidebarPageItem {...page}>{pageLabel}</SidebarPageItem>
                </li>
              ))}
            </ul>
          </div>
        </div>
      ) : null}
    </li>
  );
}

function moveFocus(event: KeyboardEvent<HTMLElement>) {
  const step = { ArrowDown: 1, ArrowUp: -1 }[event.key];
  if (!step && event.key !== 'Home' && event.key !== 'End') {
    return;
  }
  const links = [...event.currentTarget.querySelectorAll<HTMLElement>('a, button')].filter(
    link => !link.closest('[inert]'),
  );
  const index = links.indexOf(document.activeElement as HTMLElement);
  if (index === -1) {
    return;
  }
  const next = step ? links[index + step] : links[event.key === 'Home' ? 0 : links.length - 1];
  if (next) {
    event.preventDefault();
    next.focus();
  }
}

/** The navigation for the place you are in: its sections, and the pages of the current one. */
export function Sidebar({
  label,
  items,
  footerItems,
  collapsed = false,
  onCollapsedChange,
  collapseKeys,
  labels,
}: SidebarProps): ReactElement {
  const toggleLabel = (collapsed ? labels?.expand : labels?.collapse) ?? '';
  const nav = useRef<HTMLElement>(null);

  useShortcut(onCollapsedChange ? collapseKeys : undefined, () => onCollapsedChange?.(!collapsed));
  // The window is listened to only while some section has a key of its own.
  const hasShortcuts = [...items, ...(footerItems ?? [])].some(
    entry => entry.shortcutKey !== undefined,
  );
  useEffect(() => {
    if (!hasShortcuts) {
      return;
    }
    const onKeyDown = (event: globalThis.KeyboardEvent) => {
      const links = nav.current?.querySelectorAll<HTMLElement>('a[data-shortcut]') ?? [];
      for (const link of links) {
        if (isPlainShortcut(event, link.dataset.shortcut ?? '')) {
          event.preventDefault();
          link.click();
          link.focus();
          return;
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [hasShortcuts]);

  return (
    // oxlint-disable-next-line jsx-a11y/no-noninteractive-element-interactions -- arrow keys move between the links inside
    <nav
      ref={nav}
      className={sidebarStyles.sidebar}
      aria-label={label}
      onKeyDown={moveFocus}
      {...(collapsed ? { 'data-collapsed': '' } : {})}
    >
      <Scroller grow fill focusable={false}>
        <div className={sidebarStyles.inner}>
          <Stack gap={0.5} render={<ul />}>
            {items.map(entry => (
              <Entry key={entry.label} entry={entry} collapsed={collapsed} />
            ))}
          </Stack>
          <div className={sidebarStyles.spacer} />
          {footerItems && footerItems.length > 0 ? (
            <>
              <div className={sidebarStyles.divider} />
              <Stack gap={0.5} render={<ul />}>
                {footerItems.map(entry => (
                  <Entry key={entry.label} entry={entry} collapsed={collapsed} footer />
                ))}
              </Stack>
            </>
          ) : null}
          {onCollapsedChange && labels ? (
            <div className={sidebarStyles.toggle}>
              <Tooltip content={toggleLabel} keys={collapseKeys} side="right">
                <Button
                  tooltip={false}
                  iconOnly
                  variant="ghost"
                  size="sm"
                  icon={collapsed ? 'caret-right' : 'caret-left'}
                  label={toggleLabel}
                  onClick={() => onCollapsedChange(!collapsed)}
                />
              </Tooltip>
            </div>
          ) : null}
        </div>
      </Scroller>
    </nav>
  );
}
