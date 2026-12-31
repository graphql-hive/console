import { useMemo, type ReactElement, type ReactNode } from 'react';
import { Banner, Row } from '@graphql-hive/honeycomb-primitives';
import { useLabels } from '../../../labels/use-labels';
import { useAppPick } from '../../../state';
import { useInstanceAttr } from '../../../state/instance-id';
import { RunBlock } from './run-block';
import { RunButton } from './run-button';
import type { RunnerLabels } from './runner.labels';
import { useRun } from './use-run';
import { runnerStyles as styles } from './runner.css';

export type RunnerProps = {
  /** The host's own controls at the end of the bar, such as Open in Lab. */
  end?: ReactNode;
  /** Strings for this placement, over the provider's. */
  labels?: Partial<RunnerLabels>;
};

/**
 * The store's operation as a runner: Run and where it goes, the operation and its variables to
 * edit, and the response or the events under them. A mutation gets a warning over Run. Seed the
 * operation with the provider's `defaults.query` and `defaults.variables`.
 */
export const Runner = ({ end, labels: own }: RunnerProps): ReactElement => {
  const labels = useLabels('runner', own);
  const run = useRun(labels);
  const { query, setQuery, variables, setVariables, schema, execute, cancel } = useAppPick(
    'query',
    'setQuery',
    'variables',
    'setVariables',
    'schema',
    'execute',
    'cancel',
  );
  const instanceAttr = useInstanceAttr();

  const subscription = run.kind === 'subscription';
  const { events } = run;
  // One line an event. Made again when an event arrives, not on every render.
  const eventLines = useMemo(
    () => events.map(event => JSON.stringify(JSON.parse(event.result))).join('\n'),
    [events],
  );
  const result = subscription
    ? {
        label: events.length > 0 ? labels.eventsReceived(run.eventCount) : labels.events,
        code: events.length > 0 ? eventLines : run.listening ? labels.waiting : labels.empty,
        language: events.length > 0 ? ('json' as const) : ('text' as const),
      }
    : run.failed || run.notSent
      ? {
          label: run.failed ? labels.responseFailed : labels.responseNotSent,
          code: run.error ?? '',
          language: 'text' as const,
        }
      : run.running || !run.ran
        ? {
            label: labels.response,
            code: run.running ? labels.waiting : labels.empty,
            language: 'text' as const,
          }
        : {
            label: labels.responseDone(run.status, run.durationMs),
            code: run.response,
            language: 'json' as const,
          };

  return (
    <div {...instanceAttr} className={styles.runner}>
      {run.kind === 'mutation' ? <Banner tone="warning">{labels.mutationWarning}</Banner> : null}
      <Row gap={3}>
        <RunButton
          running={run.listening}
          onRun={() => void execute()}
          onStop={cancel}
          label={labels.run}
          stopLabel={labels.stop}
          disabled={run.running}
        />
        <span className={styles.endpoint}>{run.where}</span>
        {end}
      </Row>
      <RunBlock
        label={labels.operation(run.kind)}
        code={query}
        schema={schema}
        onCodeChange={setQuery}
      />
      <RunBlock
        label={labels.variables}
        code={variables}
        language="json"
        onCodeChange={setVariables}
      />
      <RunBlock
        label={result.label}
        code={result.code}
        language={result.language}
        // A stream would be read out event by event.
        announce={!subscription}
      />
    </div>
  );
};
