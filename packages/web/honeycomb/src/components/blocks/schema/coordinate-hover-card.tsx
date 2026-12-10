import type { ReactElement, ReactNode } from 'react';
import { CodeLabel, Link, type LinkProps } from '@graphql-hive/honeycomb-primitives';
import { OperationList, type OperationEntry } from '../../data/operation-list/operation-list';
import { coordinateHoverCardStyles as styles } from './type-page.css';

export type CoordinateHoverCardProps = {
  /** What the coordinate is, before its subgraphs: "Field · Defined in". */
  overline: string;
  subgraphs?: readonly string[];
  /** The schema coordinate: `User.email`. */
  coordinate: string;
  /** Its usage in a sentence or two. */
  body?: ReactNode;
  /** Metadata pairs, such as "owner: accounts". */
  metadata?: readonly string[];
  /** The operations that ask for it most. */
  operations?: readonly OperationEntry[];
  /** Where to go from here, such as Open the type and Try it. */
  links?: readonly LinkProps[];
};

type PairProps = { pair: string };

function Pair({ pair }: PairProps): ReactElement {
  return <CodeLabel truncate>{pair}</CodeLabel>;
}

type SubgraphProps = { name: string };

function Subgraph({ name }: SubgraphProps): ReactElement {
  return <CodeLabel icon="package">{name}</CodeLabel>;
}

/**
 * Figma's CoordinateHoverCard: what opens on hovering a field in the SDL view. It is the card's
 * content; the host puts it in a Popover.
 */
export function CoordinateHoverCard({
  overline,
  subgraphs = [],
  coordinate,
  body,
  metadata = [],
  operations = [],
  links = [],
}: CoordinateHoverCardProps): ReactElement {
  return (
    <div className={styles.root}>
      <div className={styles.head}>
        <span className={styles.overline}>{overline}</span>
        {subgraphs.map(subgraph => (
          <Subgraph key={subgraph} name={subgraph} />
        ))}
      </div>
      <span className={styles.coordinate}>{coordinate}</span>
      {body ? <p className={styles.body}>{body}</p> : null}
      {metadata.length > 0 ? (
        <div className={styles.metadata}>
          {metadata.map(pair => (
            <Pair key={pair} pair={pair} />
          ))}
        </div>
      ) : null}
      {operations.length > 0 ? <OperationList items={operations} /> : null}
      {links.length > 0 ? (
        <div className={styles.links}>
          {links.map((link, index) => (
            <Link key={index} {...link} />
          ))}
        </div>
      ) : null}
    </div>
  );
}
