import type { KeyboardEvent, ReactElement } from 'react';
import type { useRender } from '@base-ui/react/use-render';
import type { IconName } from '../icon/icon';
import { SidebarItem, SidebarPageItem } from './sidebar-item';
import * as styles from './sidebar.css';

type Destination = {
  label: string;
  href?: string;
  /** The page the person is on. */
  current?: boolean;
  /** The element to render for the link, an `a` by default. Pass a router's link here. */
  render?: useRender.RenderProp;
  onClick?: () => void;
};

export type SidebarPage = Destination;

export type SidebarEntry = Destination & {
  icon: IconName;
  shortcutKey?: string;
  /** Pages of this section. They show while the item or one of them is current. */
  pages?: readonly SidebarPage[];
};

export type SidebarProps = {
  /** Names the navigation for assistive technology, such as "Target". */
  label: string;
  /** The first item is the place's home. */
  items: readonly SidebarEntry[];
  /** Items kept at the bottom under a divider, such as Settings. */
  footerItems?: readonly SidebarEntry[];
};

function Entry({ entry }: { entry: SidebarEntry }): ReactElement {
  const { pages, label, current, ...item } = entry;
  const pageIsCurrent = pages?.some(page => page.current) ?? false;
  const open = !!current || pageIsCurrent;

  return (
    <li className={styles.entry}>
      <SidebarItem {...item} current={pageIsCurrent ? 'section' : current}>
        {label}
      </SidebarItem>
      {pages && pages.length > 0 ? (
        <div className={styles.pagesWrap} {...(open ? { 'data-open': '' } : { inert: '' })}>
          <div className={styles.pagesClip}>
            <ul className={styles.pages}>
              {pages.map(({ label: pageLabel, ...page }) => (
                <li key={pageLabel} className={styles.entry}>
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
export function Sidebar({ label, items, footerItems }: SidebarProps): ReactElement {
  return (
    // oxlint-disable-next-line jsx-a11y/no-noninteractive-element-interactions -- arrow keys move between the links inside
    <nav className={styles.sidebar} aria-label={label} onKeyDown={moveFocus}>
      <ul className={styles.list}>
        {items.map(entry => (
          <Entry key={entry.label} entry={entry} />
        ))}
      </ul>
      <div className={styles.spacer} />
      {footerItems && footerItems.length > 0 ? (
        <>
          <div className={styles.divider} />
          <ul className={styles.list}>
            {footerItems.map(entry => (
              <Entry key={entry.label} entry={entry} />
            ))}
          </ul>
        </>
      ) : null}
    </nav>
  );
}
