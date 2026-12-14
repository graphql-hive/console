import type { ExecutionResult, TransportFactory } from '@graphql-hive/apiary/state';
import type { RunApiary } from '../components/patterns/run-sheet/run-apiary';
import { operationBodies } from './insights';

const endpoint = 'https://api.the-guild.dev/graphql';

/** Figma's four kinds of RunSheet: what each opens with. */
export const runSheets = {
  field: {
    title: 'Try User.fullName',
    description:
      'A starter query that selects this field, run from your browser against the endpoint set for this target. Edit it before you run it; nothing is saved.',
    query: 'query TryUserFullName {\n  me {\n    id\n    fullName\n  }\n}',
    variables: '{}',
  },
  variables: {
    title: 'Run MemberList',
    description:
      'This operation takes variables, and Hive doesn’t store the values clients sent. Fill them in before you run it; nothing is saved.',
    query: operationBodies.query,
    variables: '{\n  "organizationSlug": ""\n}',
  },
  mutation: {
    title: 'Run UpdateProfile',
    description: 'Check the operation and its variables before you run it; nothing is saved.',
    query: operationBodies.mutation,
    variables: '{\n  "input": {}\n}',
  },
  subscription: {
    title: 'Run MemberAdded',
    description: 'Subscriptions stay open and stream events until you stop them. Nothing is saved.',
    query: operationBodies.subscription,
    variables: '{\n  "organizationSlug": "the-guild"\n}',
  },
} satisfies Record<
  string,
  { title: string; description: string; query: string; variables: string }
>;

export const runResults = ['data', 'errors', 'no response', 'slow'] as const;

export type RunResult = (typeof runResults)[number];

const wait = (ms: number, signal?: AbortSignal) =>
  new Promise<void>((resolve, reject) => {
    const timer = setTimeout(resolve, ms);
    signal?.addEventListener('abort', () => {
      clearTimeout(timer);
      reject(new DOMException('Aborted', 'AbortError'));
    });
  });

const exchange = {
  status: 200,
  requestHeaders: { 'content-type': 'application/json' },
  responseHeaders: { 'content-type': 'application/graphql-response+json' },
};

const me = { id: 'usr_01', displayName: 'User', fullName: 'User' };

/**
 * Stands in for the endpoint: nothing is sent. Each run answers after a moment with `result`, and
 * a subscription streams three events and stays open until it is stopped.
 */
export const runTransport =
  (result: RunResult): TransportFactory =>
  () => ({
    execute: async function* (request, options): AsyncGenerator<ExecutionResult> {
      await wait(result === 'slow' ? 60_000 : 900, options?.signal);
      if (result === 'no response') throw new TypeError('Failed to fetch');
      options?.onExchange?.(exchange);
      if (request.query.trimStart().startsWith('subscription')) {
        for (const n of [7, 8, 9]) {
          yield { data: { memberAdded: { id: `usr_0${n}`, fullName: 'User' } } };
          await wait(1200, options?.signal);
        }
        await wait(3_600_000, options?.signal);
        return;
      }
      yield result === 'errors'
        ? { data: { me: null }, errors: [{ message: 'Not signed in', path: ['me'] }] }
        : { data: { me } };
    },
  });

/** Hive's words over Apiary's: a run from a Hive page is a request from Hive. */
export const runLabels = {
  runner: {
    resultNoResponse: (to: string) =>
      `Your browser couldn’t reach ${to}. It may be down, or it may not allow requests from Hive (CORS).`,
  },
};

/** The runner's store on fixtures, opening with `query` and answering with `result`. */
export const runApiary = (
  { query, variables = '{}' }: { query: string; variables?: string },
  result: RunResult = 'data',
): RunApiary => ({
  connection: { endpoint },
  defaults: { query, variables },
  labels: runLabels,
  setup: { persist: false, transport: runTransport(result) },
});

/** The operation a Run button in a table sends: it needs no variables. */
export const runOperation = (name: string) =>
  `query ${name} {\n  me {\n    id\n    displayName\n    fullName\n  }\n}`;
