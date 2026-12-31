import type { ReactElement, ReactNode } from 'react';
import {
  Button,
  Icon,
  Menu,
  RowContent,
  rowElement,
  type IconName,
  type MenuItems,
  type RowLink,
  type StatusProps,
} from '@graphql-hive/honeycomb-primitives';
import { listStyles } from '@graphql-hive/honeycomb-primitives/styles/list.css';
import { actionListStyles as styles } from './action-list.css';

/** A row is a link with `href` or `render`, a button with `onClick`, and plain text with neither. */
const DEFAULT_TONE = 'default';

export type ActionEntry = RowLink & {
  icon: IconName;
  title: string;
  /** Where the thing stands: "OIDC · 2 domains", "€84 · Paid". */
  subtitle?: ReactNode;
  /**
   * Colors the icon. `danger` is for something wrong now, such as a failing check or an export
   * that failed; `warning` for something that soon will be, such as a token about to expire.
   */
  tone?: 'default' | 'danger' | 'warning';
  /** `danger` colors the title too, for the thing itself having failed: an expired token. */
  titleTone?: 'default' | 'danger';
  /** A dot at the row's end. `label` names the state for assistive technology. */
  status?: { tone: NonNullable<StatusProps['tone']>; label: string };
  /** A quiet word at the row's end: what the row does ("Export"), or when it happened ("4 min ago"). */
  type?: ReactNode;
  /** A caret at the row's end, for a row that goes to a page. */
  caret?: boolean;
  /** What can be done with the thing, behind a button that shows on hover. `label` names it. */
  menu?: { label: string; items: MenuItems };
  /** Draws the whole row in the disabled color, for something that no longer works. */
  disabled?: boolean;
  /** Makes the row a button. */
  onClick?: () => void;
  /** Fills the row while what it opened, such as a panel, is showing. */
  selected?: boolean;
};

export type ActionListProps = {
  /** The rows, in the order they are shown. */
  items: readonly ActionEntry[];
  /** A line under the rows, such as that some are hidden by the person's permissions. */
  footnote?: ReactNode;
};

function ActionListItem({
  icon,
  title,
  subtitle,
  tone = 'default',
  titleTone = 'default',
  status,
  type,
  caret = false,
  menu,
  disabled = false,
  onClick,
  selected = false,
  ...link
}: ActionEntry): ReactElement {
  const end = caret ? (
    <span className={styles.caret}>
      <Icon name="caret-right" />
    </span>
  ) : menu && !disabled ? (
    <span className={styles.menu}>
      <Menu
        align="end"
        trigger={<Button iconOnly variant="ghost" size="xs" icon="dots-three" label={menu.label} />}
        items={menu.items}
      />
    </span>
  ) : undefined;
  const content = (
    <RowContent
      start={
        <span className={styles.lead[tone]}>
          <Icon name={icon} />
        </span>
      }
      subtitle={
        subtitle === undefined ? undefined : <span className={styles.quiet}>{subtitle}</span>
      }
      status={status}
      type={type === undefined ? undefined : <span className={styles.quiet}>{type}</span>}
      end={end}
    >
      <span className={styles.title[disabled ? DEFAULT_TONE : titleTone]}>{title}</span>
    </RowContent>
  );
  const state = {
    ...(selected ? { 'data-selected': '' } : {}),
    ...(disabled ? { 'data-disabled': '' } : {}),
  };
  const isLink = link.href !== undefined || link.render !== undefined;

  return (
    <li className={styles.item}>
      {onClick && !isLink ? (
        <button type="button" className={styles.row} onClick={onClick} {...state}>
          {content}
        </button>
      ) : (
        rowElement(link, undefined, { className: styles.row, onClick, ...state }, content)
      )}
    </li>
  );
}

/**
 * Things to open or do, one per row: a setting that goes to its page, a file to download, an
 * export to start, a token to manage, or what needs the person, such as a firing alert. Each row
 * says where the thing stands in its second line.
 */
export function ActionList({ items, footnote }: ActionListProps): ReactElement {
  // A row holds its menu's state, so it is keyed by what it is, not by its place. Rows that share
  // an address and a title are told apart by their order.
  const seen = new Map<string, number>();
  return (
    <div className={styles.root}>
      <ul className={listStyles.list}>
        {items.map(item => {
          const name = `${item.href ?? ''}|${item.title}`;
          const nth = seen.get(name) ?? 0;
          seen.set(name, nth + 1);
          return <ActionListItem key={`${name}#${nth}`} {...item} />;
        })}
      </ul>
      {footnote ? <p className={styles.footnote}>{footnote}</p> : null}
    </div>
  );
}
