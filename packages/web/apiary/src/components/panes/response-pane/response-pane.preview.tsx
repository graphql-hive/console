import { useState, type ReactElement } from 'react';
import { createPreview, type NavPath } from 'react-foundry';
import { ApiaryProvider } from '../../../state';
import { createApiaryStore, type AppState } from '../../../store';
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

// The pane reads the last run from the store, so each preview seeds a store in that state.
const Seeded = ({ state }: { state: Partial<AppState> }): ReactElement => {
  const [store] = useState(() => {
    const created = createApiaryStore({ persist: false });
    created.setState(state);
    return created;
  });

  return (
    <div style={{ width: 400, height: 560 }}>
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

export const OverHttp = createPreview({
  label: 'Over HTTP',
  render: () => (
    <Seeded state={{ response: json({ data: { product } }), durationMs: 142, exchange }} />
  ),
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
