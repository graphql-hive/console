import type { ReactElement, ReactNode } from 'react';
import type { RowLink } from '../../primitives/link/row-link';
import { RowTitle } from '../../primitives/link/row-title';
import { listStyles } from '../../../styles/list.css';
import { tokenListStyles } from './token-list.css';

/** With `href`, the whole row is the link's click target. */
export type TokenEntry = RowLink & {
  /** The token's name: "ci-publish". */
  name: string;
  /** When it expires: "in 6 days", "30 Nov". */
  expires: ReactNode;
};

export type TokenListProps = {
  /** The access tokens that expire soon, soonest first. */
  items: readonly TokenEntry[];
};

function TokenListItem({ name, expires, href, render }: TokenEntry): ReactElement {
  return (
    <li className={tokenListStyles.row}>
      <span className={tokenListStyles.name}>
        <RowTitle variant="codeSmall" href={href} render={render}>
          {name}
        </RowTitle>
      </span>
      <span className={tokenListStyles.expires}>{expires}</span>
    </li>
  );
}

/** The access tokens about to expire: each by name, with when. */
export function TokenList({ items }: TokenListProps): ReactElement {
  return (
    <ul className={`${listStyles.list} ${listStyles.spaced}`}>
      {items.map((item, index) => (
        <TokenListItem key={index} {...item} />
      ))}
    </ul>
  );
}
