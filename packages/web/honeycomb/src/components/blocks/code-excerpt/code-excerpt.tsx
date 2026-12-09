import type { ReactElement } from 'react';
import { Editor } from '@graphql-hive/apiary/components';
import { codeExcerptStyles } from './code-excerpt.css';

/** Apiary's name for each language. */
export const editorLanguage = { graphql: 'graphql', json: 'json5', text: undefined } as const;

export type CodeExcerptProps = {
  /** The text to show. */
  code: string;
  /** What it is written in, for its colors. `text` has none. */
  language?: 'graphql' | 'json' | 'text';
};

/**
 * Figma's CodeExcerpt: a few lines of GraphQL or JSON to read, in Apiary's
 * read-only editor. No line numbers and no editing.
 */
export function CodeExcerpt({ code, language = 'graphql' }: CodeExcerptProps): ReactElement {
  return (
    <div className={codeExcerptStyles.root}>
      <Editor language={editorLanguage[language]} value={code} readOnly plain height="auto" />
    </div>
  );
}
