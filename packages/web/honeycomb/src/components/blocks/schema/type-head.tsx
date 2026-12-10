import type { ReactElement, ReactNode } from 'react';
import { CodeLabel } from '@graphql-hive/honeycomb-primitives';
import { PageHead } from '../../layouts/page-head/page-head';
import { typeHeadStyles as styles } from './type-page.css';

export type TypeHeadProps = {
  /** The kind in words, before the subgraphs: "Object type · Defined in". */
  overline?: string;
  /** The subgraphs that define the type. */
  subgraphs?: readonly string[];
  /** The kind as the schema spells it: `type`, `interface`, `union`, `enum`, `input` or `scalar`. */
  keyword: string;
  name: string;
  /** The interfaces it implements, as the schema writes them: "implements Node & Actor". */
  implements?: string;
  /** The type's own description from the schema. */
  description?: ReactNode;
  /** The headline: how much the type is used, and what needs a look. */
  title?: ReactNode;
  /** Only the keyword and the name show, since they come from the link. */
  loading?: boolean;
};

type SubgraphProps = { name: string };

function Subgraph({ name }: SubgraphProps): ReactElement {
  return <CodeLabel icon="package">{name}</CodeLabel>;
}

/** Figma's TypeHead: the kind and subgraphs, the signature, the type's description and the headline. */
export function TypeHead({
  overline,
  subgraphs = [],
  keyword,
  name,
  implements: interfaces,
  description,
  title,
  loading = false,
}: TypeHeadProps): ReactElement {
  // The headline is the page's heading. Without one the signature is.
  const Signature = title && !loading ? 'div' : 'h1';
  return (
    <div className={styles.root}>
      <div className={styles.identity}>
        {overline && !loading ? (
          <div className={styles.overline}>
            <span className={styles.kind}>{overline}</span>
            {subgraphs.map(subgraph => (
              <Subgraph key={subgraph} name={subgraph} />
            ))}
          </div>
        ) : null}
        <Signature className={styles.signature}>
          <span className={styles.keyword}>{keyword}</span>
          <span className={styles.name}>{name}</span>
          {interfaces && !loading ? <span className={styles.implements}>{interfaces}</span> : null}
        </Signature>
        {description && !loading ? <p className={styles.description}>{description}</p> : null}
      </div>
      {title && !loading ? <PageHead title={title} /> : null}
    </div>
  );
}
