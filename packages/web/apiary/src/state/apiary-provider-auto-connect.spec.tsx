import { buildSchema } from 'graphql';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { render } from '@testing-library/react';
import type * as StateModule from '../store';

const { connect } = vi.hoisted(() => ({
  connect: vi.fn(() => Promise.resolve()),
}));

// Swaps connect on every store the provider creates, so no network is touched.
vi.mock('../store', async importOriginal => {
  const actual = await importOriginal<typeof StateModule>();
  return {
    ...actual,
    createApiaryStore: (options: Parameters<typeof actual.createApiaryStore>[0]) => {
      const store = actual.createApiaryStore(options);
      store.setState({ connect });
      return store;
    },
  };
});

const { ApiaryProvider } = await import('./apiary-provider');

const schema = buildSchema(`type Query { a: String }`);

describe('ApiaryProvider autoConnect', () => {
  beforeEach(() => {
    connect.mockClear();
  });

  it('stays off by default', () => {
    render(
      <ApiaryProvider connection={{ endpoint: 'https://one.example.com' }}>{null}</ApiaryProvider>,
    );

    expect(connect).not.toHaveBeenCalled();
  });

  it('introspects on mount', () => {
    render(
      <ApiaryProvider
        connection={{ endpoint: 'https://one.example.com' }}
        setup={{ autoConnect: true }}
      >
        {null}
      </ApiaryProvider>,
    );

    expect(connect).toHaveBeenCalledOnce();
  });

  it('introspects again when the endpoint changes', () => {
    const view = render(
      <ApiaryProvider
        connection={{ endpoint: 'https://one.example.com' }}
        setup={{ autoConnect: true }}
      >
        {null}
      </ApiaryProvider>,
    );

    view.rerender(
      <ApiaryProvider
        connection={{ endpoint: 'https://two.example.com' }}
        setup={{ autoConnect: true }}
      >
        {null}
      </ApiaryProvider>,
    );

    expect(connect).toHaveBeenCalledTimes(2);
  });

  it('skips introspection when a schema is given', () => {
    render(
      <ApiaryProvider
        connection={{ endpoint: 'https://one.example.com', schema }}
        setup={{ autoConnect: true }}
      >
        {null}
      </ApiaryProvider>,
    );

    expect(connect).not.toHaveBeenCalled();
  });
});
