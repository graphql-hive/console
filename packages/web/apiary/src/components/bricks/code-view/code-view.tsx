import type { GraphQLSchema } from 'graphql';
import { Editor } from '../editor/editor';

const editorLanguage = { graphql: 'graphql', json: 'json5', text: undefined } as const;

export type CodeViewProps = {
  code: string;
  /** What it is written in, for its colors. `text` has none. */
  language?: 'graphql' | 'json' | 'text';
  /** Numbers the lines, for a whole document. */
  lineNumbers?: boolean;
  /** Names the code for assistive technology. */
  label?: string;
  /** Makes the code editable: called with the new text on every edit. Read only without it. */
  onCodeChange?: (code: string) => void;
  /** For completion and checks while GraphQL is edited. */
  schema?: GraphQLSchema | null;
};

/** Code to read in place, as tall as its lines, with no frame of its own. */
export const CodeView = ({
  code,
  language = 'graphql',
  lineNumbers = false,
  label,
  onCodeChange,
  schema,
}: CodeViewProps) => (
  <Editor
    language={editorLanguage[language]}
    value={code}
    onChange={onCodeChange}
    readOnly={!onCodeChange}
    schema={schema ?? undefined}
    label={label}
    lineNumbers={lineNumbers}
    plain
    height="auto"
  />
);
