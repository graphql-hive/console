import { useMemo } from 'react';
import { javascript } from '@codemirror/lang-javascript';
import { placeholder } from '@codemirror/view';
import { Banner, Button, Toggle } from '@graphql-hive/honeycomb-primitives';
import { useLabels } from '../../../labels/use-labels';
import { useAppStore } from '../../../state';
import { useInstanceAttr } from '../../../state/instance-id';
import { CodeEditor } from '../sdl-shared/code-editor';
import { codeEditorTheme } from '../sdl-shared/code-editor-theme';
import { diagnostics } from '../sdl-shared/diagnostics';
import { checkScript } from './check-script';
import type { PreflightEditorLabels } from './preflight-editor.labels';
import { preflightEditorStyles as styles } from './preflight-editor.css';

export type PreflightEditorProps = {
  /** Strings for this placement, over the provider's. */
  labels?: Partial<PreflightEditorLabels>;
};

/**
 * The preflight script: JavaScript that runs in the browser before every operation while its switch
 * is on, checked as it is typed. Test runs it once without sending an operation; what it logs shows in the response pane.
 * Who it is shared with, why it is read-only and where edits go are the host's `data.preflight`.
 */
export const PreflightEditor = ({ labels: own }: PreflightEditorProps = {}) => {
  const labels = useLabels('preflightEditor', own);
  const { sharedWith, readOnly, onChange } = useAppStore.use.data().preflight ?? {};
  const {
    preflightEnabled: enabled,
    setPreflightEnabled: setEnabled,
    preflightScript: script,
    setPreflightScript: setScript,
    preflight: run,
    testPreflight: test,
    cancel,
  } = useAppStore.pick(
    'preflightEnabled',
    'setPreflightEnabled',
    'preflightScript',
    'setPreflightScript',
    'preflight',
    'testPreflight',
    'cancel',
  );
  const instanceAttr = useInstanceAttr();
  const testing = run?.state === 'running' && run.test;

  const extensions = useMemo(
    () => [
      javascript(),
      codeEditorTheme,
      placeholder(labels.placeholder),
      diagnostics(
        script => checkScript(script, labels.syntaxError),
        () => {},
      ),
    ],
    [labels.placeholder, labels.syntaxError],
  );

  return (
    <div {...instanceAttr} className={styles.container}>
      <div className={styles.head}>
        <Toggle label={labels.enabled} checked={enabled} onCheckedChange={setEnabled} />
        <div className={styles.spacer} />
        {testing ? (
          <Button variant="secondary" size="sm" onClick={cancel}>
            {labels.stop}
          </Button>
        ) : (
          <Button
            variant="secondary"
            size="sm"
            disabled={script.trim() === ''}
            onClick={() => void test()}
          >
            {labels.test}
          </Button>
        )}
      </div>
      <div className={styles.banner}>
        <Banner tone="warning" lead={labels.sharedLead}>
          {labels.shared(sharedWith)}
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
