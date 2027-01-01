import { useMemo } from 'react';
import { useAppPick } from '../../../state';
import { LOCAL_ENDPOINT } from '../../../store';
import { errorCount, parseResponse } from '../../../store/execution/error-count';
import { isMock } from '../../../store/execution/is-mock';
import { operationKind } from '../../../store/execution/operation-kind';
import type { RunnerLabels } from './runner.labels';

/** What a runner shows about the operation in the store and its last run. */
export const useRun = (labels: RunnerLabels) => {
  const {
    query,
    operationName,
    cursor,
    endpoint,
    mock,
    data,
    useGetForQueries: useGet,
    status,
    response,
    error,
    errorKind,
    durationMs,
    exchange,
    subscription,
    events,
    eventsDropped,
  } = useAppPick(
    'query',
    'operationName',
    'cursor',
    'endpoint',
    'mock',
    'data',
    'useGetForQueries',
    'status',
    'response',
    'error',
    'errorKind',
    'durationMs',
    'exchange',
    'subscription',
    'events',
    'eventsDropped',
  );

  const errors = useMemo(
    () => (response === '' ? 0 : errorCount(parseResponse(response))),
    [response],
  );
  const kind = operationKind(query, operationName, cursor) ?? 'query';
  const listening = subscription === 'listening';
  const ran = durationMs !== undefined || status !== 'idle' || events.length > 0;
  const where = isMock({ mock, data })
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
    eventCount: events.length + eventsDropped,
    errors,
  };
};
