import { duration, plural } from '../../../labels/format';
import { type OperationKind } from '../../../shared/operation-kinds';

export type RunnerLabels = {
  run: string;
  stop: string;
  /** Where the operation goes: "POST https://…", or "Listening · https://…" while a subscription is open. */
  endpoint: (to: { method: 'GET' | 'POST'; endpoint: string; listening: boolean }) => string;
  /** In place of the endpoint when Lab answers from the schema. */
  mock: string;
  /** In place of the endpoint when the operation runs in this browser against the schema. */
  local: string;
  /** Over the operation, by its kind. */
  operation: (kind: OperationKind) => string;
  variables: string;
  /** Above Run, for an operation that changes data. */
  mutationWarning: string;
  response: string;
  /** The response's label once it is back: "Response · 200 · 142 ms". */
  responseDone: (status: number | undefined, durationMs: number | undefined) => string;
  /** The response's label when the endpoint did not answer. */
  responseFailed: string;
  /** The response's label when the run stopped before it was sent, such as variables that do not parse. */
  responseNotSent: string;
  events: string;
  /** The events' label once some have come: "Events · 3 received". */
  eventsReceived: (count: number) => string;
  /** In the response before anything has run. */
  empty: string;
  /** In the response while it waits. */
  waiting: string;
  /** Names an operation that has none, in a result's labels. */
  untitled: string;
  /** Over the operation in a one-click result. */
  resultOperation: string;
  /** A one-click result's response label: "productPage · 200 · 142 ms". */
  resultDone: (name: string, status: number | undefined, durationMs: number | undefined) => string;
  resultRunning: (name: string) => string;
  resultFailed: (name: string) => string;
  /** Under a response that came back with errors. */
  resultErrors: (count: number) => string;
  /** Under a run that got no response. */
  resultNoResponse: (endpoint: string) => string;
};

const timing = (status: number | undefined, durationMs: number | undefined) =>
  [status, durationMs === undefined ? undefined : duration(Math.round(durationMs))]
    .filter(part => part !== undefined)
    .join(' · ');

const joined = (...parts: string[]) => parts.filter(part => part !== '').join(' · ');

export const defaultRunnerLabels: RunnerLabels = {
  run: 'Run',
  stop: 'Stop',
  endpoint: ({ method, endpoint, listening }) =>
    listening ? `Listening · ${endpoint}` : `${method} ${endpoint}`,
  mock: 'Answers are made up from the schema',
  local: 'Runs in this browser',
  operation: kind =>
    kind === 'mutation' ? 'Mutation' : kind === 'subscription' ? 'Subscription' : 'Query',
  variables: 'Variables',
  mutationWarning: 'This is a mutation. Running it changes data at the endpoint below.',
  response: 'Response',
  responseDone: (status, durationMs) => joined('Response', timing(status, durationMs)),
  responseFailed: 'Response · Failed',
  responseNotSent: 'Response · Not sent',
  events: 'Events',
  eventsReceived: count => `Events · ${count} received`,
  empty: 'Run the operation to see its response.',
  waiting: 'Waiting for a response…',
  untitled: 'Untitled',
  resultOperation: 'Operation',
  resultDone: (name, status, durationMs) => joined(name, timing(status, durationMs)),
  resultRunning: name => `${name} · running`,
  resultFailed: name => `${name} · no response`,
  resultErrors: count => plural(count, 'GraphQL error'),
  resultNoResponse: endpoint =>
    `Your browser couldn’t reach ${endpoint}. It may be down, or it may not allow requests from this page (CORS).`,
};
