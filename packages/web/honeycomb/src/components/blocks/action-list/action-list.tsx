import type { ReactElement, ReactNode } from 'react';
import { RowContent } from '../../floating/menu/menu';
import { Icon, type IconName } from '../../foundations/icon/icon';
import { rowElement, type RowLink } from '../../primitives/link/row-link';
import type { StatusProps } from '../../primitives/status/status';
import { listStyles } from '../../../styles/list.css';
import { actionListStyles } from './action-list.css';

/** A row is a link with `href` or `render`, a button with `onClick`, and plain text with neither. */
export type ActionEntry = RowLink & {
  icon: IconName;
  title: string;
  /** Where the thing stands: "OIDC · 2 domains", "€84 · Paid". */
  subtitle?: ReactNode;
  /** `danger` is for something that went wrong, such as an export that failed. */
  tone?: 'default' | 'danger';
  /** A dot at the row's end. `label` names the state for assistive technology. */
  status?: { tone: NonNullable<StatusProps['tone']>; label: string };
  /** A quiet word at the row's end for what the row does: "Export", "Download", "Set up". */
  type?: ReactNode;
  /** A caret at the row's end, for a row that goes to a page. */
  caret?: boolean;
  /** Makes the row a button. */
  onClick?: () => void;
  /** Fills the row while what it opened, such as a panel, is showing. */
  selected?: boolean;
};

export type ActionListProps = {
  /** The rows, in the order they are shown. */
  items: readonly ActionEntry[];
};

function ActionListItem({
  icon,
  title,
  subtitle,
  tone = 'default',
  status,
  type,
  caret = false,
  onClick,
  selected = false,
  ...link
}: ActionEntry): ReactElement {
  const content = (
    <RowContent
      start={
        <span className={actionListStyles.lead[tone]}>
          <Icon name={icon} />
        </span>
      }
      subtitle={subtitle}
      status={status}
      type={type}
      end={
        caret ? (
          <span className={actionListStyles.caret}>
            <Icon name="caret-right" />
          </span>
        ) : undefined
      }
    >
      <span className={actionListStyles.title[tone]}>{title}</span>
    </RowContent>
  );
  const state = selected ? { 'data-selected': '' } : {};
  const isLink = link.href !== undefined || link.render !== undefined;

  return (
    <li className={actionListStyles.item}>
      {onClick && !isLink ? (
        <button type="button" className={listStyles.menuRow} onClick={onClick} {...state}>
          {content}
        </button>
      ) : (
        rowElement(link, undefined, { className: listStyles.menuRow, onClick, ...state }, content)
      )}
    </li>
  );
}

/**
 * Things to open or do, one per row: a setting that goes to its page, a file to download, an
 * export to start. Each row says where the thing stands in its second line.
 */
export function ActionList({ items }: ActionListProps): ReactElement {
  return (
    <ul className={listStyles.list}>
      {items.map((item, index) => (
        <ActionListItem key={index} {...item} />
      ))}
    </ul>
  );
}
