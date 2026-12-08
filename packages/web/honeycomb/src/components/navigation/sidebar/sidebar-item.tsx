import { forwardRef, type ComponentPropsWithoutRef, type ReactNode } from 'react';
import { useRender } from '@base-ui/react/use-render';
import { Icon, type IconName } from '../../foundations/icon/icon';
import { Kbd } from '../../primitives/kbd/kbd';
import { sidebarStyles } from './sidebar.css';

type LinkProps = Omit<ComponentPropsWithoutRef<'a'>, 'className' | 'style' | 'children'> & {
  /** The page the person is on. `section` marks an item whose nested page is the current one. */
  current?: boolean | 'section';
  /** The element to render, an `a` by default. Pass a router's link here. */
  render?: useRender.RenderProp;
  /** The label, in sentence case. */
  children: ReactNode;
};

export type SidebarItemProps = LinkProps & {
  icon: IconName;
  /** The key that goes to this item, shown as a keycap at the row's end. */
  shortcutKey?: string;
  /** The icon-only form, for the collapsed sidebar. The label stays readable to assistive technology. */
  collapsed?: boolean;
};

/** A place in the sidebar: an icon and a label. */
export const SidebarItem = forwardRef<HTMLElement, SidebarItemProps>(function SidebarItem(
  { icon, shortcutKey, collapsed = false, current = false, render, children, ...rest },
  ref,
) {
  return useRender({
    defaultTagName: 'a',
    render,
    ref,
    props: {
      ...rest,
      className: sidebarStyles.item,
      ...(current
        ? { 'aria-current': current === 'section' ? ('true' as const) : ('page' as const) }
        : {}),
      ...(collapsed ? { 'data-collapsed': '' } : {}),
      ...(shortcutKey ? { 'data-shortcut': shortcutKey } : {}),
      children: (
        <>
          <span className={sidebarStyles.itemIcon}>
            <Icon name={icon} />
          </span>
          <span className={sidebarStyles.itemLabel}>{children}</span>
          {shortcutKey ? (
            <span className={sidebarStyles.itemKey}>
              <Kbd size="sm">{shortcutKey}</Kbd>
            </span>
          ) : null}
        </>
      ),
    },
  });
});

export type SidebarPageItemProps = LinkProps & {
  /** The row as it looks in the collapsed sidebar's flyout, where it reads as a menu row. */
  flyout?: boolean;
};

/** A page under a sidebar item. No icon; a long label wraps to a second line. */
export const SidebarPageItem = forwardRef<HTMLElement, SidebarPageItemProps>(
  function SidebarPageItem({ current = false, flyout = false, render, children, ...rest }, ref) {
    return useRender({
      defaultTagName: 'a',
      render,
      ref,
      props: {
        ...rest,
        className: flyout ? sidebarStyles.flyoutRow : sidebarStyles.pageItem,
        ...(current
          ? { 'aria-current': current === 'section' ? ('true' as const) : ('page' as const) }
          : {}),
        children,
      },
    });
  },
);
