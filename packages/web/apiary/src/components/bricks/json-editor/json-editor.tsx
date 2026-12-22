import { useLabels } from '../../../labels/use-labels';
import { formatJson } from '../editor/format';
import { CodeEditor, type CodeEditorProps } from '../sdl-shared/code-editor';
import type { SdlLabels } from '../sdl-shared/sdl.labels';
import type { JsonSchema } from './diagnose-json';
import type { JsonEditorLabels } from './json-editor.labels';
import { useJsonEditorExtensions } from './use-json-editor-extensions';

export type JsonEditorProps = CodeEditorProps & {
  /**
   * JSON schema to check against, draft 7 unless `$schema` says otherwise. A
   * string `errorMessage` in a schema replaces the message for what it fails.
   */
  schema?: JsonSchema | boolean;
  /** Strings for this placement, over the provider's: the editor's own and its messages'. */
  labels?: Partial<JsonEditorLabels & SdlLabels>;
};

/**
 * An editor for strict JSON, checked against a JSON schema. Problems are shown
 * under their lines and reported to the host, all as errors. Prop-driven; needs
 * no ApiaryProvider.
 */
export const JsonEditor = ({
  schema,
  onDiagnostics,
  label,
  labels: own,
  ...editor
}: JsonEditorProps) => {
  const labels = useLabels('jsonEditor', own);
  const extensions = useJsonEditorExtensions({ schema, onDiagnostics, label, labels });

  return <CodeEditor {...editor} format={formatJson} extensions={extensions} labels={own} />;
};
