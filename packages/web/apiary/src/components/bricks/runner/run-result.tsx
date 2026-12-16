import { useEffect, useRef, useState, type ReactElement, type ReactNode } from 'react';
import { Status } from '@graphql-hive/honeycomb-primitives';
import { useLabels } from '../../../labels/use-labels';
import { useAppStore } from '../../../state';
import { useInstanceAttr } from '../../../state/instance-id';
import { firstOperationName } from '../operations-list/document-operations';
import { RunBlock } from './run-block';
import type { RunnerLabels } from './runner.labels';
import { useRun } from './use-run';
import { runnerStyles as styles } from './runner.css';

export type RunResultProps = {
  /** Runs the store's operation once, as soon as the result is shown. */
  autoRun?: boolean;
  /** The host's own link under the result, such as Open in Lab. */
  end?: ReactNode;
  /** Strings for this placement, over the provider's. */
  labels?: Partial<RunnerLabels>;
};

/**
 * What an operation run in one click shows, for a popover under its Run button: the operation,
 * closed until its label is pressed, then the response, its errors, or why there is none.
 */
export const RunResult = ({ autoRun = false, end, labels: own }: RunResultProps): ReactElement => {
  const labels = useLabels('runner', own);
  const run = useRun(labels);
  const { query, execute } = useAppStore.pick('query', 'execute');
  const instanceAttr = useInstanceAttr();
  const [document, setDocument] = useState<'closed' | 'open'>('closed');
  const started = useRef(false);

  useEffect(() => {
    if (!autoRun || started.current) return;
    started.current = true;
    void execute();
  }, [autoRun, execute]);

  const name = firstOperationName(query) ?? labels.untitled;
  const response = run.failed
    ? { label: labels.resultFailed(name), code: run.error ?? '', language: 'text' as const }
    : run.running || !run.ran
      ? { label: labels.resultRunning(name), code: labels.waiting, language: 'text' as const }
      : {
          label: labels.resultDone(name, run.status, run.durationMs),
          code: run.notSent ? (run.error ?? '') : run.response,
          language: run.notSent ? ('text' as const) : ('json' as const),
        };

  return (
    <div {...instanceAttr} className={styles.result}>
      <RunBlock
        label={labels.resultOperation}
        code={query}
        toggle={document}
        onToggleChange={setDocument}
      />
      <RunBlock label={response.label} code={response.code} language={response.language} announce />
      {run.errors > 0 && !run.running ? (
        <Status tone="danger">{labels.resultErrors(run.errors)}</Status>
      ) : null}
      {run.failed ? <p className={styles.note}>{labels.resultNoResponse(run.endpoint)}</p> : null}
      {end ? <span className={styles.end}>{end}</span> : null}
    </div>
  );
};
