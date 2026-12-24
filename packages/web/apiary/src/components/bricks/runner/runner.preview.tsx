import type { ReactNode } from 'react';
import { createPreview, type NavPath } from 'react-foundry';
import { Button, Link } from '@graphql-hive/honeycomb-primitives';
import { ApiaryProvider } from '../../../state';
import type { ExecutionResult, TransportFactory } from '../../../store';
import { demoSchema, demoSubscription } from '../../../testing/demo';
import { RunResult } from './run-result';
import { Runner } from './runner';

export const nav: NavPath = 'Bricks/Runner';

const endpoint = 'https://api.example.com/graphql';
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

// Nothing is sent from a preview: each answers as an endpoint would, after a moment.
const answering =
  (outcome: 'data' | 'errors' | 'no response' | 'events'): TransportFactory =>
  () => ({
    async *execute(_request, options): AsyncGenerator<ExecutionResult> {
      await wait(700, options?.signal);
      if (outcome === 'no response') throw new TypeError('Failed to fetch');
      options?.onExchange?.(exchange);
      if (outcome === 'events') {
        for (const [minute, status] of ['PAID', 'SHIPPED', 'DELIVERED'].entries()) {
          yield {
            data: { orderUpdated: { status, updatedAt: `2026-11-17T09:3${minute}:00Z` } },
          };
          await wait(1200, options?.signal);
        }
        await wait(60_000, options?.signal);
        return;
      }
      yield outcome === 'errors'
        ? { data: { me: null }, errors: [{ message: 'Not signed in', path: ['me'] }] }
        : { data: { me: { id: 'usr_01', displayName: 'Sam Rivera' } } };
    },
  });

const Framed = ({
  query,
  variables = '{}',
  outcome = 'data',
  width = 480,
  children,
}: {
  query: string;
  variables?: string;
  outcome?: Parameters<typeof answering>[0];
  width?: number;
  children: ReactNode;
}) => (
  <div style={{ width }}>
    <ApiaryProvider
      connection={{ endpoint, schema: demoSchema }}
      defaults={{ query, variables }}
      setup={{ transport: answering(outcome) }}
    >
      {children}
    </ApiaryProvider>
  </div>
);

const openInLab = (
  <Button variant="ghost" size="sm" href="#lab">
    Open in Lab
  </Button>
);

const tryField = 'query TryUserDisplayName {\n  me {\n    id\n    displayName\n  }\n}';

// Run sends the operation as it stands in the editor, with the variables under it.
export const Query = createPreview(() => (
  <Framed query={tryField}>
    <Runner end={openInLab} />
  </Framed>
));

export const NoResponse = createPreview({
  label: 'No response',
  render: () => (
    <Framed query={tryField} outcome="no response">
      <Runner end={openInLab} />
    </Framed>
  ),
});

export const Mutation = createPreview(() => (
  <Framed
    query={
      'mutation WriteReview($upc: ID!, $rating: Int!, $body: String!) {\n  writeReview(upc: $upc, rating: $rating, body: $body) {\n    id\n  }\n}'
    }
    variables={
      '{\n  "upc": "top-1",\n  "rating": 5,\n  "body": "Sturdy and easy to put together."\n}'
    }
  >
    <Runner end={openInLab} />
  </Framed>
));

// Run becomes Stop while it listens, and the events come in under it.
export const Subscription = createPreview(() => (
  <Framed query={demoSubscription.query} variables={demoSubscription.variables} outcome="events">
    <Runner end={openInLab} />
  </Framed>
));

const oneClick = 'query Me {\n  me {\n    id\n    displayName\n  }\n}';
const lab = (
  <Link kind="internal" href="#lab">
    Open in Lab
  </Link>
);

// What a Run button in a table shows under it: running, then the response.
export const Result = createPreview(() => (
  <Framed query={oneClick} width={340}>
    <RunResult autoRun end={lab} />
  </Framed>
));

export const ResultWithErrors = createPreview({
  label: 'Result with errors',
  render: () => (
    <Framed query={oneClick} outcome="errors" width={340}>
      <RunResult autoRun end={lab} />
    </Framed>
  ),
});

export const ResultNoResponse = createPreview({
  label: 'Result, no response',
  render: () => (
    <Framed query={oneClick} outcome="no response" width={340}>
      <RunResult autoRun end={lab} />
    </Framed>
  ),
});
