import type { ReactElement } from 'react';
import { Link, type LinkProps } from '@graphql-hive/honeycomb-primitives';
import { CodeExcerpt } from '../code-excerpt/code-excerpt';
import { appsStyles as styles } from './apps.css';

export type AppOperationDetailProps = {
  /** The operation's whole document. */
  document: string;
  /** Where to go from the operation: its numbers in Insights, and the Lab. */
  links: readonly (LinkProps & { id: string })[];
};

/** What an open row of an app deployment's operations shows: the document over its links. */
export function AppOperationDetail({ document, links }: AppOperationDetailProps): ReactElement {
  return (
    <div className={styles.operation}>
      <CodeExcerpt code={document} lineNumbers />
      {links.length > 0 ? (
        <div className={styles.operationLinks}>
          {links.map(({ id, ...link }) => (
            <Link key={id} kind="internal" {...link} />
          ))}
        </div>
      ) : null}
    </div>
  );
}
