import { SectionHead } from '@graphql-hive/honeycomb-primitives';
import { useLabels } from '../../../labels/use-labels';
import { useAppStore } from '../../../state';
import { useInstanceAttr } from '../../../state/instance-id';
import { parseVariables } from '../../../store';
import { Editor } from '../editor/editor';
import type { VariablesEditorLabels } from './variables-editor.labels';
import { variablesEditorStyles } from './variables-editor.css';

export type VariablesEditorProps = {
  /** Explicit height; defaults to filling the parent. */
  height?: number | string;
  frame?: 'none' | 'bordered';
  /** Heading text. Omit to render the editor alone. */
  label?: string;
  /** Strings for this placement, over the provider's. */
  labels?: Partial<VariablesEditorLabels>;
};

/**
 * The operation's variables, as an optional brick. Deliberately not part of
 * DocumentPane: an embed that has no use for variables should not pay for one.
 */
export const VariablesEditor = ({
  height = 160,
  frame = 'bordered',
  label,
  labels: own,
}: VariablesEditorProps) => {
  const labels = useLabels('variablesEditor', own);
  const { variables, setVariables } = useAppStore.pick('variables', 'setVariables');

  // Reported here rather than only at execution, since the editor highlights
  // json5 and the mistake is easier to fix while looking at it.
  const parsed = parseVariables(variables);

  const instanceAttr = useInstanceAttr();

  return (
    <div {...instanceAttr} className={variablesEditorStyles.container}>
      {label && <SectionHead label={label} rule={false} />}

      <Editor
        language="json5"
        value={variables}
        onChange={setVariables}
        frame={frame}
        height={height}
      />

      {!parsed.ok && (
        <div className={variablesEditorStyles.error} role="alert">
          {labels.invalid}
        </div>
      )}
    </div>
  );
};
