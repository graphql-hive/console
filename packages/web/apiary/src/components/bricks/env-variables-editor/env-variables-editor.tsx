import { useMemo } from 'react';
import { placeholder } from '@codemirror/view';
import { useLabels } from '../../../labels/use-labels';
import { useAppStore } from '../../../state';
import { useInstanceAttr } from '../../../state/instance-id';
import { Editor } from '../editor/editor';
import { PaneNote } from '../pane/pane';
import type { EnvVariablesEditorLabels } from './env-variables-editor.labels';
import { envVariablesEditorStyles as styles } from './env-variables-editor.css';

export type EnvVariablesEditorProps = {
  /** Strings for this placement, over the provider's. */
  labels?: Partial<EnvVariablesEditorLabels>;
};

/**
 * Env variables: one `name=value` per line, kept in this browser. A value is used by writing
 * `{{name}}` in a header, a variable or the endpoint.
 */
export const EnvVariablesEditor = ({ labels: own }: EnvVariablesEditorProps = {}) => {
  const labels = useLabels('envVariablesEditor', own);
  const { environment, setEnvironment } = useAppStore.pick('environment', 'setEnvironment');
  const instanceAttr = useInstanceAttr();
  const extensions = useMemo(() => placeholder(labels.placeholder), [labels.placeholder]);

  return (
    <div {...instanceAttr} className={styles.container}>
      <PaneNote>
        {labels.noteStart}
        <span className={styles.code}>name=value</span>
        {labels.noteMiddle}
        <span className={styles.code}>{'{{name}}'}</span>
        {labels.noteEnd}
      </PaneNote>
      <div className={styles.editor}>
        <Editor
          value={environment}
          onChange={setEnvironment}
          label={labels.editorLabel}
          extensions={extensions}
        />
      </div>
    </div>
  );
};
