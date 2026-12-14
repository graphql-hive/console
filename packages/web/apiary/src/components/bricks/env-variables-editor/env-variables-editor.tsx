import { useAppStore } from '../../../state';
import { useInstanceAttr } from '../../../state/instance-id';
import { Editor } from '../editor/editor';
import { envVariablesEditorStyles as styles } from './env-variables-editor.css';

/**
 * Env variables: one `name=value` per line, kept in this browser. A value is used by writing
 * `{{name}}` in a header, a variable or the endpoint.
 */
export const EnvVariablesEditor = () => {
  const environment = useAppStore.use.environment();
  const setEnvironment = useAppStore.use.setEnvironment();
  const instanceAttr = useInstanceAttr();

  return (
    <div {...instanceAttr} className={styles.container}>
      <div className={styles.note}>
        Kept in this browser. One <span className={styles.code}>name=value</span> per line; use a
        value as <span className={styles.code}>{'{{name}}'}</span> in headers, variables and the
        endpoint.
      </div>
      <div className={styles.editor}>
        <Editor value={environment} onChange={setEnvironment} />
      </div>
    </div>
  );
};
