import type { ReactElement, ReactNode } from 'react';
import { Icon, type IconName } from '../icon/icon';
import { KeyCombo } from '../kbd/kbd';
import { Tag } from '../tag/tag';
import * as styles from './menu-panel.css';

export type MenuPanelHeadProps = {
  /** A neutral Tag after the title, such as the organization. */
  tag?: ReactNode;
  /** An icon-only ghost Button at the end of the row. */
  action?: ReactNode;
  /** The title. */
  children: ReactNode;
};

/** The title row of a panel-size popover. */
export function MenuPanelHead({ tag, action, children }: MenuPanelHeadProps): ReactElement {
  return (
    <div className={styles.panelHead}>
      <span className={styles.panelTitle}>{children}</span>
      {tag ? <Tag>{tag}</Tag> : null}
      <span className={styles.spacer} />
      {action}
    </div>
  );
}

export type MenuHintProps = {
  /** One or two keys. */
  keys: readonly string[];
  /** What the keys do, in a word or two. */
  children: ReactNode;
};

/** One key hint in a MenuFooter. */
export function MenuHint({ keys, children }: MenuHintProps): ReactElement {
  return (
    <span className={styles.hint}>
      <KeyCombo keys={keys} />
      {children}
    </span>
  );
}

export type MenuFooterProps = {
  /** A hint or a Link pushed to the end of the row. */
  end?: ReactNode;
  /** MenuHints, read from the start. */
  children?: ReactNode;
};

/** The footer of a popover: key hints, and one more hint or a link at the end. */
export function MenuFooter({ end, children }: MenuFooterProps): ReactElement {
  return (
    <div className={styles.footer}>
      {children}
      <span className={styles.spacer} />
      {end}
    </div>
  );
}

export type MenuEmptyStateProps = {
  icon: IconName;
  title: ReactNode;
  /** A small soft Button under the text. */
  action?: ReactNode;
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
    <div className={styles.empty} {...(dimmed ? { 'data-dimmed': '' } : {})}>
      <span className={styles.emptyTile}>
        <Icon name={icon} />
      </span>
      <span className={styles.emptyTitle}>{title}</span>
      <span className={styles.emptyBody}>{children}</span>
      {action}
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
    <div className={styles.skeleton} aria-hidden>
      {lead ? <span className={styles.skeletonLead} /> : null}
      <span className={styles.skeletonText}>
        <span className={styles.skeletonTitle}>
          <span className={styles.titleBar[length]} />
        </span>
        {lines === 'two' ? (
          <span className={styles.skeletonSubtitle}>
            <span className={styles.subtitleBar[length]} />
          </span>
        ) : null}
      </span>
    </div>
  );
}
