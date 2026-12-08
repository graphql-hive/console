import type { ReactElement, ReactNode } from 'react';
import type { RowLink } from '../../primitives/link/row-link';
import { RowTitle } from '../../primitives/link/row-title';
import { listStyles } from '../../../styles/list.css';
import { subgraphListStyles } from './subgraph-list.css';

/** With `href`, the whole row is the link's click target. */
export type SubgraphEntry = RowLink & {
  /** The subgraph's name: "products". */
  name: string;
  /** When it was last published: "published 2 h ago". */
  meta?: ReactNode;
};

export type SubgraphListProps = {
  /** The subgraphs of a target, most recently published first. */
  items: readonly SubgraphEntry[];
};

function SubgraphListItem({ name, meta, href, render }: SubgraphEntry): ReactElement {
  return (
    <li className={subgraphListStyles.row}>
      <RowTitle variant="code" href={href} render={render}>
        {name}
      </RowTitle>
      <span className={subgraphListStyles.leader} />
      {meta ? <span className={subgraphListStyles.meta}>{meta}</span> : null}
    </li>
  );
}

/** The subgraphs of a target by name, each with when it was last published. */
export function SubgraphList({ items }: SubgraphListProps): ReactElement {
  return (
    <ul className={listStyles.list}>
      {items.map((item, index) => (
        <SubgraphListItem key={index} {...item} />
      ))}
    </ul>
  );
}
