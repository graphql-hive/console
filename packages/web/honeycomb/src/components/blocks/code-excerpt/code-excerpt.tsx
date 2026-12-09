import type { ReactElement } from 'react';
import { Editor } from '@graphql-hive/apiary/components';
import { codeExcerptStyles } from './code-excerpt.css';

export type CodeExcerptProps = {
  /** The text to show. */
  code: string;
  /** What it is written in, for its colors. */
  language?: 'graphql' | 'json';
};

/**
 * Figma's CodeExcerpt: a few lines of GraphQL or JSON to read, in Apiary's
 * read-only editor. No line numbers and no editing.
 */
export function CodeExcerpt({ code, language = 'graphql' }: CodeExcerptProps): ReactElement {
  return (
    <div className={codeExcerptStyles.root}>
      <Editor
        language={language === 'json' ? 'json5' : 'graphql'}
        value={code}
        readOnly
        plain
        height="auto"
      />
    </div>
  );
}
