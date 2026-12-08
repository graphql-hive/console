import type { ReactElement, ReactNode } from 'react';
import { RowContent } from '../../floating/menu/menu';
import { Icon, type IconName } from '../../foundations/icon/icon';
import { rowElement, type RowLink } from '../../primitives/link/row-link';
import { listStyles } from '../../../styles/list.css';
import { attentionListStyles } from './attention-list.css';

export type AttentionEntry = RowLink & {
  /** What kind of thing it is: a firing alert, a failing check, a token about to expire. */
  icon: IconName;
  /** `danger` for something that is wrong now, `warning` for something that soon will be. */
  tone?: 'danger' | 'warning';
  title: string;
  /** Where it is: "storefront-api / staging". */
  subtitle?: ReactNode;
  /** When it started or when it is due: "4 min ago", "expires 23 Nov". */
  time?: ReactNode;
};

export type AttentionListProps = {
  /** What needs the person, most urgent first. */
  items: readonly AttentionEntry[];
  /** A line under the rows, such as that some are hidden by the person's permissions. */
  footnote?: ReactNode;
};

function AttentionListItem({
  icon,
  tone = 'danger',
  title,
  subtitle,
  time,
  ...link
}: AttentionEntry): ReactElement {
  return (
    <li className={attentionListStyles.item}>
      {rowElement(
        link,
        undefined,
        { className: listStyles.menuRow },
        <RowContent
          start={
            <span className={attentionListStyles.lead[tone]}>
              <Icon name={icon} />
            </span>
          }
          subtitle={subtitle}
          type={time}
        >
          {title}
        </RowContent>,
      )}
    </li>
  );
}

/** What needs the person across the organization: failing checks, firing alerts and expiring tokens. */
export function AttentionList({ items, footnote }: AttentionListProps): ReactElement {
  return (
    <div className={attentionListStyles.root}>
      <ul className={listStyles.list}>
        {items.map((item, index) => (
          <AttentionListItem key={index} {...item} />
        ))}
      </ul>
      {footnote ? <p className={attentionListStyles.footnote}>{footnote}</p> : null}
    </div>
  );
}
