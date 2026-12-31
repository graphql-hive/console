import { useState, type ReactElement } from 'react';
import { createPreview, type NavPath } from 'react-foundry';
import { ApiaryProvider } from '../../../state';
import { createApiaryStore, type ApiaryData, type AppState } from '../../../store';
import { cartPlan, otherKindsPlan } from './query-plan/__fixtures__/plans';
import { ResponsePane } from './response-pane';

export const nav: NavPath = 'Panes/Response Pane';

const product = {
  upc: 'top-1',
  name: 'Table',
  price: { amount: 899, currency: 'EUR' },
  inStock: true,
  reviews: [
    { rating: 5, body: 'Solid and easy to build.', author: { fullName: 'User One' } },
    { rating: 3, body: 'Smaller than it looks.', author: { fullName: 'User Two' } },
  ],
};

const search = Array.from({ length: 248 }, (_, index) => ({
  name: index % 2 === 0 ? 'Table' : 'Table lamp',
  price: { amount: 899 - index },
  description: 'A solid oak piece that seats six and folds flat for storage.',
}));

const json = (result: unknown) => JSON.stringify(result, null, 2);

const exchange = {
  status: 200,
  requestHeaders: {
    accept: 'application/graphql-response+json, application/json',
    'content-type': 'application/json',
    'x-request-source': 'lab',
  },
  responseHeaders: {
    'cache-control': 'no-store',
    'content-length': '412',
    'content-type': 'application/graphql-response+json; charset=utf-8',
    'x-trace-id': '8f2c1d7a4b6e4c0f9a31',
  },
};

// The pane reads the last run from the store, so each preview seeds a store in that state.
// A finished run went over HTTP, so it has headers unless the preview says otherwise.
const Seeded = ({
  state,
  queryPlan,
  width = 400,
}: {
  state: Partial<AppState>;
  queryPlan?: ApiaryData['queryPlan'];
  width?: number;
}): ReactElement => {
  // eslint-disable-next-line react/hook-use-state
  const [store] = useState(() => {
    const created = createApiaryStore({ data: { queryPlan } });
    created.setState(
      state.durationMs !== undefined && !('exchange' in state) ? { exchange, ...state } : state,
    );
    return created;
  });

  return (
    <div style={{ width, height: 560 }}>
      <ApiaryProvider store={store}>
        <ResponsePane />
      </ApiaryProvider>
    </div>
  );
};

export const AfterARun = createPreview({
  label: 'After a run',
  render: () => <Seeded state={{ response: json({ data: { product } }), durationMs: 142 }} />,
});

export const OverHttpWithErrors = createPreview({
  label: 'Over HTTP with errors',
  render: () => (
    <Seeded
      state={{
        response: json({
          errors: [{ message: 'Not authorized', extensions: { code: 'UNAUTHORIZED' } }],
        }),
        durationMs: 58,
        exchange: { ...exchange, status: 401 },
      }}
    />
  ),
});

export const Errors = createPreview(() => (
  <Seeded
    state={{
      response: json({
        errors: [
          {
            message: 'No product has the upc top-9',
            path: ['product'],
            extensions: { code: 'NOT_FOUND' },
          },
        ],
        data: { product: null },
      }),
      durationMs: 96,
    }}
  />
));

export const LargeResponse = createPreview({
  label: 'Large response',
  render: () => <Seeded state={{ response: json({ data: { search } }), durationMs: 388 }} />,
});

export const Running = createPreview(() => <Seeded state={{ status: 'fetching' }} />);

export const NothingRunYet = createPreview({
  label: 'Nothing run yet',
  render: () => <Seeded state={{}} />,
});

export const NotSent = createPreview({
  label: 'Not sent',
  render: () => (
    <Seeded
      state={{
        status: 'error',
        errorKind: 'not-sent',
        error: 'Variables are not valid JSON: unexpected token at line 2.',
      }}
    />
  ),
});

export const NoResponse = createPreview({
  label: 'No response',
  render: () => (
    <Seeded state={{ status: 'error', errorKind: 'no-response', error: 'Failed to fetch' }} />
  ),
});

const event = (status: string, updatedAt: string) => ({
  at: Date.parse(updatedAt),
  result: json({ data: { orderUpdated: { status, updatedAt } } }),
});

const events = [
  event('SHIPPED', '2026-12-10T14:02:41Z'),
  event('PACKED', '2026-12-10T14:02:08Z'),
  event('PAID', '2026-12-10T14:01:22Z'),
];

// The chip counts how long the subscription has been open.
export const Listening = createPreview(() => (
  <Seeded
    state={{
      status: 'streaming',
      subscription: 'listening',
      subscriptionStartedAt: Date.now() - 42_000,
      events,
      response: events[0]!.result,
    }}
  />
));

export const WaitingForTheFirstEvent = createPreview({
  label: 'Waiting for the first event',
  render: () => (
    <Seeded
      state={{ status: 'fetching', subscription: 'listening', subscriptionStartedAt: Date.now() }}
    />
  ),
});

// The events stay until the next run or Clear.
export const Stopped = createPreview(() => (
  <Seeded state={{ subscription: 'stopped', events, response: events[0]!.result }} />
));

export const Disconnected = createPreview(() => (
  <Seeded
    state={{
      subscription: 'disconnected',
      events,
      response: events[0]!.result,
      error: 'The endpoint closed the connection (1006).',
    }}
  />
));

const help = { label: 'How to send query plans', href: '#' };

// Click the Query plan tab. Pick a fetch for what it does; the last button is full screen, which
// only a Workspace or Lab can give it.
export const QueryPlan = createPreview({
  label: 'Query plan',
  render: () => (
    <Seeded
      queryPlan={{ help }}
      state={{
        response: json({ data: { product }, extensions: { queryPlan: cartPlan } }),
        durationMs: 142,
      }}
    />
  ),
});

export const QueryPlanWide = createPreview({
  label: 'Query plan, wide',
  render: () => (
    <Seeded
      width={1100}
      queryPlan={{ help }}
      state={{
        response: json({ data: { product }, extensions: { queryPlan: cartPlan } }),
        durationMs: 142,
      }}
    />
  ),
});

export const QueryPlanOtherKinds = createPreview({
  label: 'Query plan, other node kinds',
  render: () => (
    <Seeded
      width={1100}
      queryPlan={{ help }}
      state={{
        response: json({ data: { product }, extensions: { queryPlan: otherKindsPlan } }),
        durationMs: 142,
      }}
    />
  ),
});

export const QueryPlanNoneSent = createPreview({
  label: 'Query plan, none sent',
  render: () => (
    <Seeded
      queryPlan={{ help }}
      state={{ response: json({ data: { product } }), durationMs: 142 }}
    />
  ),
});

export const PreflightFailed = createPreview({
  label: 'Preflight failed',
  render: () => (
    <Seeded
      state={{
        status: 'error',
        errorKind: 'not-sent',
        error: 'TypeError: token is undefined',
        operationName: 'productPage',
        preflightEnabled: true,
        preflight: { state: 'failed', test: false, durationMs: 212 },
        responseView: 'preflight',
        responseViewPicked: true,
        preflightLogs: [
          { at: Date.parse('2026-12-10T14:02:30Z'), level: 'system', message: 'Preflight started' },
          {
            at: Date.parse('2026-12-10T14:02:30Z'),
            level: 'error',
            message: 'TypeError: token is undefined',
            line: 12,
          },
          {
            at: Date.parse('2026-12-10T14:02:30Z'),
            level: 'system',
            message: 'Preflight failed after 212 ms',
          },
        ],
      }}
    />
  ),
});
