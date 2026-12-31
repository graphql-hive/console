import { useLabels } from '../../../labels/use-labels';
import { formatGraphql } from '../editor/format';
import { CodeEditor, type CodeEditorProps } from '../sdl-shared/code-editor';
import type { SdlLabels } from '../sdl-shared/sdl.labels';
import type { SdlEditorLabels } from './sdl-editor.labels';
import { useSdlEditorExtensions } from './use-sdl-editor-extensions';

export type SdlEditorProps = CodeEditorProps & {
  /**
   * SDL that also counts as defined, e.g. the published schema. It is not
   * checked itself, and the document wins where both define a name.
   */
  contextSdl?: string;
  /**
   * Shown beside completions that come from `contextSdl`, e.g. "published".
   * Defaults to what each name is, such as "enum".
   */
  contextLabel?: string;
  /** Strings for this placement, over the provider's: the editor's own and its messages'. */
  labels?: Partial<SdlEditorLabels & SdlLabels>;
};

/**
 * An editor for SDL: colors, folding, completion of type and directive names,
 * and problems shown under their lines and reported to the host. A type that
 * nothing defines is a warning, everything else an error. Prop-driven; needs no
 * ApiaryProvider.
 */
export const SdlEditor = ({
  contextSdl,
  contextLabel,
  onDiagnostics,
  label,
  labels: own,
  ...editor
}: SdlEditorProps) => {
  const labels = useLabels('sdlEditor', own);
  const extensions = useSdlEditorExtensions({
    contextSdl,
    contextLabel,
    onDiagnostics,
    label,
    labels,
  });

  return <CodeEditor {...editor} format={formatGraphql} extensions={extensions} labels={own} />;
};
