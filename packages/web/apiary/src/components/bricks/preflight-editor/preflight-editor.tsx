import { useMemo } from 'react';
import { javascript } from '@codemirror/lang-javascript';
import { placeholder } from '@codemirror/view';
import { Banner, Button, Toggle } from '@graphql-hive/honeycomb-primitives';
import { useAppStore } from '../../../state';
import { useInstanceAttr } from '../../../state/instance-id';
import { CodeEditor } from '../sdl-shared/code-editor';
import { codeEditorTheme } from '../sdl-shared/code-editor-theme';
import { diagnostics } from '../sdl-shared/diagnostics';
import { checkScript } from './check-script';
import { preflightEditorStyles as styles } from './preflight-editor.css';

export type PreflightEditorProps = {
  /** Who else can read the script and runs it, such as the name of the target. */
  sharedWith?: string;
  /** Makes the script read-only, and says why in a line over it. */
  readOnly?: string;
  /** Called with the script on every edit, for the host to save. */
  onChange?: (script: string) => void;
};

const PLACEHOLDER = `// Runs before each operation in Lab
// lab.environment.set("token", "...") writes an env variable
// lab.request.headers.set("authorization", "...") sets a header
// await lab.prompt("Email") asks for a value`;

/**
 * The preflight script: JavaScript that runs in the browser before every operation while its switch
 * is on, checked as it is typed. Test runs it once without sending an operation; what it logs shows in the response pane.
 */
export const PreflightEditor = ({ sharedWith, readOnly, onChange }: PreflightEditorProps) => {
  const enabled = useAppStore.use.preflightEnabled();
  const setEnabled = useAppStore.use.setPreflightEnabled();
  const script = useAppStore.use.preflightScript();
  const setScript = useAppStore.use.setPreflightScript();
  const run = useAppStore.use.preflight();
  const test = useAppStore.use.testPreflight();
  const cancel = useAppStore.use.cancel();
  const instanceAttr = useInstanceAttr();
  const testing = run?.state === 'running' && run.test;

  const extensions = useMemo(
    () => [
      javascript(),
      codeEditorTheme,
      placeholder(PLACEHOLDER),
      diagnostics(checkScript, () => {}),
    ],
    [],
  );

  return (
    <div {...instanceAttr} className={styles.container}>
      <div className={styles.head}>
        <Toggle label="Run before every operation" checked={enabled} onCheckedChange={setEnabled} />
        <div className={styles.spacer} />
        {testing ? (
          <Button variant="secondary" size="sm" onClick={cancel}>
            Stop
          </Button>
        ) : (
          <Button
            variant="secondary"
            size="sm"
            disabled={script.trim() === ''}
            onClick={() => void test()}
          >
            Test
          </Button>
        )}
      </div>
      <div className={styles.banner}>
        <Banner tone="warning" lead="Shared script:">
          {`${sharedWith ? `everyone with access to ${sharedWith}` : 'everyone who can open Lab here'} can read it, so don’t write secrets in it. It runs in each person’s own browser, never on Hive, and the values it sets or asks for stay on their device.`}
        </Banner>
        {readOnly ? <Banner tone="info">{readOnly}</Banner> : null}
      </div>
      <div className={styles.editor}>
        <CodeEditor
          value={script}
          readOnly={readOnly !== undefined}
          onChange={next => {
            setScript(next);
            onChange?.(next);
          }}
          extensions={extensions}
        />
      </div>
    </div>
  );
};
