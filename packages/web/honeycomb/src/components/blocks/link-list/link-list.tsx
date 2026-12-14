import type { ReactElement, ReactNode } from 'react';
import { RowTitle, type RowLink } from '@graphql-hive/honeycomb-primitives';
import { listStyles } from '@graphql-hive/honeycomb-primitives/styles/list.css';
import { linkListStyles as styles } from './link-list.css';

/** With `href`, the whole row is the link's click target. */
export type LinkEntry = RowLink & {
  /** A ticket's subject, a token's name. */
  title: string;
  /** A line under the title: "Waiting on you · updated 2 h ago". */
  meta?: ReactNode;
  /** A word at the row's end: "in 6 days". */
  end?: ReactNode;
};

export type LinkListProps = {
  items: readonly LinkEntry[];
  /** `codeSmall` for a name that is code, such as a token's. */
  font?: 'bodyDense' | 'codeSmall';
  /** `warning` for something about to run out, such as a token's expiry. */
  endTone?: 'quiet' | 'warning';
};

function LinkListItem({
  title,
  meta,
  end,
  href,
  render,
  font,
  endTone,
}: LinkEntry & Required<Pick<LinkListProps, 'font' | 'endTone'>>): ReactElement {
  return (
    <li className={styles.row}>
      <span className={styles.text}>
        <RowTitle variant={font} href={href} render={render}>
          {title}
        </RowTitle>
        {meta ? <span className={styles.meta}>{meta}</span> : null}
      </span>
      {end ? <span className={styles.end[endTone]}>{end}</span> : null}
    </li>
  );
}

/** Things to open, one link per row, such as the open support tickets or the tokens about to expire. */
export function LinkList({
  items,
  font = 'bodyDense',
  endTone = 'quiet',
}: LinkListProps): ReactElement {
  return (
    <ul className={`${listStyles.list} ${listStyles.spaced}`}>
      {items.map((item, index) => (
        <LinkListItem key={index} {...item} font={font} endTone={endTone} />
      ))}
    </ul>
  );
}
