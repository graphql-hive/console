import type { DenseTableColumn } from '@graphql-hive/honeycomb-primitives';
import type { PreflightLog, PreflightRun } from '../../../store';
import { time } from './log-time';
import type { ResponsePaneLabels } from './response-pane.labels';
import { TableSection } from './table-section';

const logColumns = (labels: ResponsePaneLabels): DenseTableColumn[] => [
  { key: 'time', header: labels.timeColumn, width: 86 },
  { key: 'message', header: labels.messageColumn },
];

const runDetail = (run: PreflightRun | undefined, labels: ResponsePaneLabels) => {
  if (!run) return labels.preflightNotRun;
  if (run.state === 'running') return labels.preflightRunning;
  const took = run.durationMs === undefined ? undefined : labels.duration(run.durationMs);
  if (run.state === 'passed')
    return run.test ? labels.preflightTested(took) : labels.preflightRan(took);
  return run.state === 'failed' ? labels.preflightFailed(took) : labels.preflightStopped(took);
};

/** What the preflight script logged in its last run, oldest first, under how the run went. */
export const PreflightLogTable = ({
  run,
  logs,
  labels,
}: {
  run: PreflightRun | undefined;
  logs: readonly PreflightLog[];
  labels: ResponsePaneLabels;
}) => (
  <TableSection
    title={labels.preflightTitle}
    detail={runDetail(run, labels)}
    label={labels.preflightLog}
    columns={logColumns(labels)}
    rows={logs.map((log, index) => {
      const message = log.line === undefined ? log.message : labels.logLine(log.message, log.line);
      return {
        key: String(index),
        cells: {
          time: time(log.at),
          message: log.level === 'error' ? { kind: 'error', value: message } : message,
        },
      };
    })}
  />
);
