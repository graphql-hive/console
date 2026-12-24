import { useId, useMemo } from 'react';
import type { GraphQLSchema } from 'graphql';
import type { Extension } from '@codemirror/state';
import { EditorView } from '@codemirror/view';
import { useLabels } from '../../../labels/use-labels';
import { scope } from '../../../theme/scope';
import { editorLabels } from './codemirror/labels';
import { plainNumbered, plain as plainSetup } from './codemirror/theme';
import type { EditorLanguage } from './codemirror/types';
import type { EditorLabels } from './editor.labels';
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
  /** Read after the name: how to use the editor by keyboard, such as how to leave it. */
  description?: string;
  /** The id of the element that says what is wrong with the text. Marks the editor invalid. */
  errorId?: string;
  /** Strings for this placement, over the provider's. */
  labels?: Partial<EditorLabels>;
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
  description,
  errorId,
  labels: own,
}: EditorProps) => {
  const labels = useLabels('editor', own);
  const descriptionId = useId();
  const described = description !== undefined;
  const describedBy = [described ? descriptionId : '', errorId ?? ''].filter(Boolean).join(' ');
  const allExtensions = useMemo(
    () => [
      editorLabels.of(labels),
      plain ? (lineNumbers ? plainNumbered : plainSetup) : [],
      label === undefined ? [] : EditorView.contentAttributes.of({ 'aria-label': label }),
      describedBy ? EditorView.contentAttributes.of({ 'aria-describedby': describedBy }) : [],
      errorId ? EditorView.contentAttributes.of({ 'aria-invalid': 'true' }) : [],
      extensions ?? [],
    ],
    [labels, plain, lineNumbers, label, describedBy, errorId, extensions],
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
    <>
      <div
        {...scope}
        ref={containerRef}
        className={editorStyles.container({ frame })}
        style={height !== undefined ? { height } : undefined}
      />
      {described ? (
        <span id={descriptionId} hidden>
          {description}
        </span>
      ) : null}
    </>
  );
};
