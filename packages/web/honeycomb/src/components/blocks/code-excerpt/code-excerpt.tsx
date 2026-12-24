import type { ReactElement } from 'react';
import { CodeView } from '@graphql-hive/apiary/components';
import { codeExcerptStyles } from './code-excerpt.css';

export type CodeExcerptProps = {
  /** The text to show. */
  code: string;
  /** What it is written in, for its colors. `text` has none. */
  language?: 'graphql' | 'json' | 'text';
  /** Numbers the lines, for a whole document. */
  lineNumbers?: boolean;
};

/**
 * Figma's CodeExcerpt: a few lines of GraphQL or JSON to read, in Apiary's
 * read-only editor. No editing.
 */
export function CodeExcerpt({
  code,
  language = 'graphql',
  lineNumbers = false,
}: CodeExcerptProps): ReactElement {
  const kind = lineNumbers ? 'numbered' : 'plain';
  return (
    <div className={codeExcerptStyles.root[kind]}>
      <CodeView code={code} language={language} lineNumbers={lineNumbers} />
    </div>
  );
}
