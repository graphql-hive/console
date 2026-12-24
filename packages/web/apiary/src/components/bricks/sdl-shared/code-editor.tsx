import { useMemo } from 'react';
import type { Extension } from '@codemirror/state';
import { useLabels } from '../../../labels/use-labels';
import { scope } from '../../../theme/scope';
import { Editor, type EditorProps } from '../editor/editor';
import type { Report } from './diagnostics';
import { messageLabels } from './message-rows';
import type { SdlLabels } from './sdl.labels';
import { codeEditorStyles } from './code-editor.css';

/** What SdlEditor and JsonEditor share. */
export type CodeEditorProps = {
  /** Controlled text. Provide together with `onChange`. */
  value?: string;
  /** Initial text for uncontrolled usage. */
  defaultValue?: string;
  /** Called with the new text on every edit. */
  onChange?: (value: string) => void;
  /**
   * Called after each check, on mount too, with the problems found and the text
   * that was checked. Checks wait for a pause in typing, so compare that text
   * with the current value before relying on the result.
   */
  onDiagnostics?: Report;
  /** Render the text read-only. It is still checked. */
  readOnly?: boolean;
  /** Accessible name. */
  label?: string;
  /** Optional visual frame around the editor. */
  frame?: 'none' | 'bordered';
  /** Defaults to filling the parent. `auto` grows with the text. */
  height?: number | string;
  minHeight?: number | string;
  /** Buttons in the corner: Prettify, where the editor can format its text, and Copy all. */
  actions?: EditorProps['actions'];
};

// SdlEditor and JsonEditor name the editor through their extensions; other placements pass `label`.
type Props = Omit<CodeEditorProps, 'onDiagnostics'> & {
  extensions: Extension;
  format?: EditorProps['format'];
  /** Strings for this placement, over the provider's. */
  labels?: Partial<SdlLabels>;
};

export const CodeEditor = ({
  frame,
  height,
  minHeight,
  extensions,
  labels: own,
  ...editor
}: Props) => {
  const { warning, error } = useLabels('sdl', own);
  const all = useMemo(
    () => [extensions, messageLabels.of({ warning, error })],
    [extensions, warning, error],
  );

  return (
    <div {...scope} className={codeEditorStyles.root({ frame })} style={{ height, minHeight }}>
      <Editor {...editor} extensions={all} />
    </div>
  );
};
