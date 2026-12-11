import { useMemo } from 'react';
import type { GraphQLSchema } from 'graphql';
import type { Extension } from '@codemirror/state';
import { EditorView } from '@codemirror/view';
import { scope } from '../../../theme/scope';
import { plainNumbered, plain as plainSetup } from './codemirror/theme';
import type { EditorLanguage } from './codemirror/types';
import { useCodemirror } from './hooks/use-codemirror';
import { editorStyles } from './editor.css';

export type EditorProps = {
  /** Language to parse and highlight; omit for plain text. */
  language?: EditorLanguage;
  /** Controlled document value. Provide together with `onChange`. */
  value?: string;
  /** Initial document value for uncontrolled usage. */
  defaultValue?: string;
  /** Called with the new document text on every edit. */
  onChange?: (value: string) => void;
  /**
   * GraphQL schema powering schema-aware completion, linting, and hover.
   * Only used when `language` is `graphql`.
   */
  schema?: GraphQLSchema;
  /** Render the document read-only. */
  readOnly?: boolean;
  /**
   * Extra CodeMirror extensions, e.g. from useOperationExtensions. Keep the
   * value stable: a new one reconfigures the editor.
   */
  extensions?: Extension;
  /** Optional visual frame around the editor. */
  frame?: 'none' | 'bordered';
  /** Explicit height; defaults to filling the parent. */
  height?: number | string;
  /**
   * Just the text: no line numbers, fold markers, active line or padding, and
   * long lines wrap. For a few lines to read inside a host's own frame.
   */
  plain?: boolean;
  /** With `plain`, keeps the line numbers beside the text. */
  lineNumbers?: boolean;
  /** Names the editor for assistive technology. */
  label?: string;
};

/**
 * A basic editor: text, language and read-only. Anything more arrives as
 * extensions. Works with or without ApiaryProvider.
 */
export const Editor = ({
  language,
  value,
  defaultValue,
  onChange,
  schema,
  readOnly,
  extensions,
  frame,
  height,
  plain = false,
  lineNumbers = false,
  label,
}: EditorProps) => {
  const allExtensions = useMemo(
    () => [
      plain ? (lineNumbers ? plainNumbered : plainSetup) : [],
      label === undefined ? [] : EditorView.contentAttributes.of({ 'aria-label': label }),
      extensions ?? [],
    ],
    [plain, lineNumbers, label, extensions],
  );
  const containerRef = useCodemirror({
    value,
    defaultValue,
    language,
    schema,
    readOnly,
    extensions: allExtensions,
    onChange,
  });

  return (
    <div
      {...scope}
      ref={containerRef}
      className={editorStyles.container({ frame })}
      style={height !== undefined ? { height } : undefined}
    />
  );
};
