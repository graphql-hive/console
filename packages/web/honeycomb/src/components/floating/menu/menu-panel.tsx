import type { ReactElement, ReactNode } from 'react';
import { Icon, type IconName } from '../../foundations/icon/icon';
import { Button, type ButtonAction } from '../../primitives/button/button';
import { KeyCombo } from '../../primitives/kbd/kbd';
import { ActionLink, type LinkAction } from '../../primitives/link/link';
import { Tag } from '../../primitives/tag/tag';
import { Menu, type MenuItems } from './menu';
import { menuPanelStyles } from './menu-panel.css';

export type MenuPanelHeadProps = {
  /** A neutral Tag after the title, such as the organization. */
  tag?: ReactNode;
  /** An icon-only action at the end of the row. With `items` it opens a menu of them. */
  action?: { icon: IconName; label: string; onClick?: () => void; items?: MenuItems };
  /** The title. */
  children: ReactNode;
};

/** The title row of a panel-size popover. */
export function MenuPanelHead({ tag, action, children }: MenuPanelHeadProps): ReactElement {
  return (
    <div className={menuPanelStyles.panelHead}>
      <span className={menuPanelStyles.panelTitle}>{children}</span>
      {tag ? <Tag>{tag}</Tag> : null}
      <span className={menuPanelStyles.spacer} />
      {action?.items ? (
        <Menu align="end" trigger={headAction(action)} items={action.items} />
      ) : action ? (
        headAction(action)
      ) : null}
    </div>
  );
}

const headAction = ({ icon, label, onClick }: NonNullable<MenuPanelHeadProps['action']>) => (
  <Button iconOnly variant="ghost" size="sm" icon={icon} label={label} onClick={onClick} />
);

/** One key hint in a footer: one or two keys, and what they do in a word or two. */
export type MenuHintEntry = { keys: readonly string[]; label: ReactNode };

export type MenuFooterProps = {
  /** Key hints, read from the start. */
  hints?: readonly (MenuHintEntry | false | undefined)[];
  /** One more hint pushed to the end of the row. */
  endHint?: MenuHintEntry;
  /** A link pushed to the end of the row. */
  link?: LinkAction;
};

/** The footer of a popover: key hints, and one more hint or a link at the end. */
export function MenuFooter({ hints = [], endHint, link }: MenuFooterProps): ReactElement {
  const hint = ({ keys, label }: MenuHintEntry) => (
    <span key={keys.join(' ')} className={menuPanelStyles.hint}>
      <KeyCombo keys={keys} />
      {label}
    </span>
  );
  return (
    <div className={menuPanelStyles.footer}>
      {hints.map(entry => (entry ? hint(entry) : null))}
      <span className={menuPanelStyles.spacer} />
      {endHint ? hint(endHint) : null}
      {link ? <ActionLink kind="internal" action={link} /> : null}
    </div>
  );
}

export type MenuEmptyStateProps = {
  icon: IconName;
  title: ReactNode;
  /** A small soft button under the text. */
  action?: Pick<ButtonAction, 'label' | 'onClick' | 'disabled'>;
  /** For a column that waits on another, such as targets before any project exists. */
  dimmed?: boolean;
  /** One or two sentences saying what goes here and how to add it. */
  children: ReactNode;
};

/** What a menu column or list shows when it has nothing in it. */
export function MenuEmptyState({
  icon,
  title,
  action,
  dimmed = false,
  children,
}: MenuEmptyStateProps): ReactElement {
  return (
    <div className={menuPanelStyles.empty} {...(dimmed ? { 'data-dimmed': '' } : {})}>
      <span className={menuPanelStyles.emptyTile}>
        <Icon name={icon} />
      </span>
      <span className={menuPanelStyles.emptyTitle}>{title}</span>
      <span className={menuPanelStyles.emptyBody}>{children}</span>
      {action ? (
        <Button variant="soft" size="sm" disabled={action.disabled} onClick={action.onClick}>
          {action.label}
        </Button>
      ) : null}
    </div>
  );
}

export type MenuSkeletonRowProps = {
  /** Match the rows that will load, so the list doesn't jump when they arrive. */
  lines?: 'one' | 'two';
  length?: 'short' | 'medium' | 'long';
  lead?: boolean;
};

/** A placeholder for a menu row while it loads. */
export function MenuSkeletonRow({
  lines = 'one',
  length = 'medium',
  lead = true,
}: MenuSkeletonRowProps): ReactElement {
  return (
    <div className={menuPanelStyles.skeleton} aria-hidden>
      {lead ? <span className={menuPanelStyles.skeletonLead} /> : null}
      <span className={menuPanelStyles.skeletonText}>
        <span className={menuPanelStyles.skeletonTitle}>
          <span className={menuPanelStyles.titleBar[length]} />
        </span>
        {lines === 'two' ? (
          <span className={menuPanelStyles.skeletonSubtitle}>
            <span className={menuPanelStyles.subtitleBar[length]} />
          </span>
        ) : null}
      </span>
    </div>
  );
}
