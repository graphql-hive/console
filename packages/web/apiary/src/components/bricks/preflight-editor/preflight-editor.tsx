import { useMemo } from 'react';
import { javascript } from '@codemirror/lang-javascript';
import { placeholder } from '@codemirror/view';
import { Banner, Toggle } from '@graphql-hive/honeycomb-primitives';
import { useLabels } from '../../../labels/use-labels';
import { useAppPick, useAppValue } from '../../../state';
import { useInstanceAttr } from '../../../state/instance-id';
import { PreflightLogTable } from '../../panes/response-pane/preflight-log';
import { useEditorActions } from '../editor/editor-actions-context';
import { editorActions, formatJavascript } from '../editor/format';
import { RunButton } from '../runner/run-button';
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
 * is on, checked as it is typed. Test runs it once without sending an operation; what it logs
 * shows under the script, and in the response pane.
 * Who it is shared with and why it is read-only are the host's `data.preflight`. What is typed is a
 * draft until the store's `savePreflight`, which is when it reaches the host through
 * `onChange.preflightScript`; Test runs the draft.
 */
export const PreflightEditor = ({ labels: own }: PreflightEditorProps = {}) => {
  const labels = useLabels('preflightEditor', own);
  const logLabels = useLabels('responsePane');
  const { sharedWith, readOnly } = useAppValue('data').preflight ?? {};
  const {
    preflightEnabled: enabled,
    setPreflightEnabled: setEnabled,
    preflightScript: saved,
    preflightDraft: draft,
    setPreflightDraft: setScript,
    preflight: run,
    preflightLogs: logs,
    testPreflight: test,
    cancel,
  } = useAppPick(
    'preflightEnabled',
    'setPreflightEnabled',
    'preflightScript',
    'preflightDraft',
    'setPreflightDraft',
    'preflight',
    'preflightLogs',
    'testPreflight',
    'cancel',
  );
  const script = draft ?? saved;
  const instanceAttr = useInstanceAttr();
  const actions = useEditorActions(editorActions);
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
        <RunButton
          running={testing}
          onRun={() => void test()}
          onStop={cancel}
          label={labels.test}
          stopLabel={labels.stop}
          variant="secondary"
          disabled={script.trim() === ''}
        />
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
          onChange={setScript}
          label={labels.editorLabel}
          extensions={extensions}
          actions={actions}
          format={formatJavascript}
        />
      </div>
      {/* The editor can sit over the response pane, so a Test shows what it logged here. */}
      {run?.test ? (
        <div className={styles.log}>
          <PreflightLogTable run={run} logs={logs} labels={logLabels} />
        </div>
      ) : null}
    </div>
  );
};
