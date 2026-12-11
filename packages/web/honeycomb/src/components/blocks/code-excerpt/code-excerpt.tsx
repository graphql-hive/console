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
  /** Numbers the lines, for a whole document. */
  lineNumbers?: boolean;
};

/**
 * Figma's CodeExcerpt: a few lines of GraphQL or JSON to read, in Apiary's
 * read-only editor. No editing. Figma draws the numbered kind by hand, from the SDL viewer's lines.
 */
export function CodeExcerpt({
  code,
  language = 'graphql',
  lineNumbers = false,
}: CodeExcerptProps): ReactElement {
  const kind = lineNumbers ? 'numbered' : 'plain';
  return (
    <div className={codeExcerptStyles.root[kind]}>
      <Editor
        language={editorLanguage[language]}
        value={code}
        readOnly
        plain
        lineNumbers={lineNumbers}
        height="auto"
      />
    </div>
  );
}
