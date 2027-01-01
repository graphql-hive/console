import { useMemo } from 'react';
import { placeholder } from '@codemirror/view';
import { useLabels } from '../../../labels/use-labels';
import { useAppPick } from '../../../state';
import { useInstanceAttr } from '../../../state/instance-id';
import { scope } from '../../../theme/scope';
import { Editor } from '../editor/editor';
import { useEditorActions } from '../editor/editor-actions-context';
import type { EditorAction } from '../editor/format';
import type { EnvVariablesEditorLabels } from './env-variables-editor.labels';
import { envVariablesEditorStyles as styles } from './env-variables-editor.css';

// name=value lines have nothing to prettify.
const fits: readonly EditorAction[] = ['copy'];

export type EnvVariablesEditorProps = {
  /** Strings for this placement, over the provider's. */
  labels?: Partial<EnvVariablesEditorLabels>;
};

/** How Env variables are written and used, for whatever holds the editor to say above it. */
export const EnvVariablesNote = ({ labels: own }: EnvVariablesEditorProps = {}) => {
  const labels = useLabels('envVariablesEditor', own);
  return (
    <>
      {labels.noteStart}
      <span {...scope} className={styles.code}>
        name=value
      </span>
      {labels.noteMiddle}
      <span {...scope} className={styles.code}>
        {'{{name}}'}
      </span>
      {labels.noteEnd}
    </>
  );
};

/**
 * Env variables: one `name=value` per line, kept in this browser. A value is used by writing
 * `{{name}}` in a header, a variable or the endpoint. EnvVariablesNote says so in words.
 */
export const EnvVariablesEditor = ({ labels: own }: EnvVariablesEditorProps = {}) => {
  const labels = useLabels('envVariablesEditor', own);
  const { environment, setEnvironment } = useAppPick('environment', 'setEnvironment');
  const instanceAttr = useInstanceAttr();
  const actions = useEditorActions(fits);
  const extensions = useMemo(() => placeholder(labels.placeholder), [labels.placeholder]);

  return (
    <div {...instanceAttr} className={styles.container}>
      <div className={styles.editor}>
        <Editor
          frame="bordered"
          value={environment}
          onChange={setEnvironment}
          label={labels.editorLabel}
          extensions={extensions}
          actions={actions}
        />
      </div>
    </div>
  );
};
