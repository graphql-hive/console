import { useAppStore } from '../../../state';
import { LOCAL_ENDPOINT } from '../../../store';
import { operationKind } from '../../../store/execution/operation-kind';
import type { RunnerLabels } from './runner.labels';

const errorCount = (response: string) => {
  try {
    const errors = (JSON.parse(response) as { errors?: unknown }).errors;
    return Array.isArray(errors) ? errors.length : 0;
  } catch {
    return 0;
  }
};

/** What a runner shows about the operation in the store and its last run. */
export const useRun = (labels: RunnerLabels) => {
  const {
    query,
    operationName,
    endpoint,
    mock,
    useGetForQueries: useGet,
    status,
    response,
    error,
    errorKind,
    durationMs,
    exchange,
    subscription,
    events,
  } = useAppStore.pick(
    'query',
    'operationName',
    'endpoint',
    'mock',
    'useGetForQueries',
    'status',
    'response',
    'error',
    'errorKind',
    'durationMs',
    'exchange',
    'subscription',
    'events',
  );

  const kind = operationKind(query, operationName) ?? 'query';
  const listening = subscription === 'listening';
  const ran = durationMs !== undefined || status !== 'idle' || events.length > 0;
  const where = mock
    ? labels.mock
    : endpoint === LOCAL_ENDPOINT
      ? labels.local
      : labels.endpoint({
          method: kind === 'query' && useGet ? 'GET' : 'POST',
          endpoint,
          listening,
        });

  return {
    kind,
    endpoint,
    where,
    listening,
    ran,
    running: status === 'fetching' || status === 'streaming',
    failed: status === 'error' && errorKind === 'no-response',
    notSent: status === 'error' && errorKind === 'not-sent',
    error,
    response,
    status: exchange?.status,
    durationMs,
    events,
    errors: response === '' ? 0 : errorCount(response),
  };
};
