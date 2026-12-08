import type { ReactElement, ReactNode } from 'react';
import type { RowLink } from '../../primitives/link/row-link';
import { RowTitle } from '../../primitives/link/row-title';
import { Status, type StatusProps } from '../../primitives/status/status';
import { listStyles } from '../../../styles/list.css';
import { checksListStyles } from './checks-list.css';

/** With `href`, the whole row is the link's click target. */
export type CheckEntry = RowLink & {
  /** What the check is about: "Remove User.legacyId". */
  title: string;
  /** Where it came from and when: "pr/1482 · 18 min ago". */
  meta?: ReactNode;
  /** How the check ended. */
  status: { tone: StatusProps['tone']; label: string };
};

export type ChecksListProps = {
  /** The latest schema checks, newest first. */
  items: readonly CheckEntry[];
};

function ChecksListItem({ title, meta, status, href, render }: CheckEntry): ReactElement {
  return (
    <li className={checksListStyles.row}>
      <div className={checksListStyles.text}>
        <RowTitle variant="bodyDense" href={href} render={render}>
          {title}
        </RowTitle>
        {meta ? <span className={checksListStyles.meta}>{meta}</span> : null}
      </div>
      <span className={checksListStyles.status}>
        <Status tone={status.tone}>{status.label}</Status>
      </span>
    </li>
  );
}

/** The latest schema checks of a target: what each was about, where it came from and how it ended. */
export function ChecksList({ items }: ChecksListProps): ReactElement {
  return (
    <ul className={listStyles.list}>
      {items.map((item, index) => (
        <ChecksListItem key={index} {...item} />
      ))}
    </ul>
  );
}
