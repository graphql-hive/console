import { buildSchema } from 'graphql';
import { describe, expect, it } from 'vitest';
import type { StateStorage } from 'zustand/middleware';
import type { StoreApi } from 'zustand/vanilla';
import { act, render } from '@testing-library/react';
import type { AppState } from '../store';
import { createTestStore } from '../test-utils/render-with-provider';
import { ApiaryProvider } from './apiary-provider';
import { useApiaryStore } from './apiary-store-context';

const DEFAULT_ENDPOINT = 'http://localhost:4000/graphql';

const schemaA = buildSchema(`type Query { a: String }`);
const schemaB = buildSchema(`type Query { b: String }`);

/** Captures the store the provider handed down, without subscribing to it. */
const Probe = ({ onStore }: { onStore: (s: StoreApi<AppState>) => void }) => {
  onStore(useApiaryStore());
  return null;
};

type ProviderProps = React.ComponentProps<typeof ApiaryProvider>;

const renderProvider = (props: ProviderProps) => {
  let captured: StoreApi<AppState> | undefined;

  // The Probe is the only child, so JSX children win over whatever the spread
  // carries and every rerender keeps reporting the current store.
  const tree = (next: ProviderProps) => (
    <ApiaryProvider {...next}>
      <Probe
        onStore={store => {
          captured = store;
        }}
      />
    </ApiaryProvider>
  );

  const view = render(tree(props));

  return {
    ...view,
    mount: (next: ProviderProps) => view.rerender(tree(next)),
    store: () => {
      if (!captured) throw new Error('provider rendered no store');
      return captured;
    },
  };
};

describe('ApiaryProvider', () => {
  it('seeds the store from config props', () => {
    const { store } = renderProvider({
      connection: {
        endpoint: 'https://api.example.com/graphql',
        headers: { authorization: 'Bearer t' },
        schema: schemaA,
      },
      defaults: { query: '{ seeded }', variables: '{ id: 1 }' },
      children: null,
    });

    const state = store().getState();
    expect(state.endpoint).toBe('https://api.example.com/graphql');
    expect(state.headers).toEqual({ authorization: 'Bearer t' });
    expect(state.schema).toBe(schemaA);
    expect(state.query).toBe('{ seeded }');
    expect(state.variables).toBe('{ id: 1 }');
  });

  // An effect written without the undefined guard clobbers the slice default at
  // mount and still passes every other test here.
  it('keeps the default endpoint when none is given', () => {
    const { store } = renderProvider({ children: null });

    expect(store().getState().endpoint).toBe(DEFAULT_ENDPOINT);
  });

  it('follows a changed endpoint prop', () => {
    const { store, mount } = renderProvider({
      connection: { endpoint: 'https://one.example.com/graphql' },
      children: null,
    });

    act(() =>
      mount({ connection: { endpoint: 'https://two.example.com/graphql' }, children: null }),
    );

    expect(store().getState().endpoint).toBe('https://two.example.com/graphql');
  });

  // Consumers inline `headers={{...}}`, so the prop's identity changes on every
  // render while its contents do not. The edit in the middle is what makes this
  // bite: comparing against store state rather than the previous prop sees a
  // difference and re-asserts the prop over the user's own headers.
  it('does not re-assert an unchanged headers prop over a user edit', () => {
    const { store, mount } = renderProvider({
      connection: { headers: { a: '1' } },
      children: null,
    });

    act(() => store().getState().setHeaders({ a: '1', edited: 'yes' }));
    act(() => mount({ connection: { headers: { a: '1' } }, children: null }));

    expect(store().getState().headers).toEqual({ a: '1', edited: 'yes' });
  });

  it('writes nothing when re-rendered with an equal headers object', () => {
    const { store, mount } = renderProvider({
      connection: { headers: { a: '1' } },
      children: null,
    });

    const writes: unknown[] = [];
    store().subscribe(state => writes.push(state.headers));

    act(() => mount({ connection: { headers: { a: '1' } }, children: null }));

    expect(writes).toHaveLength(0);
  });

  it('follows a genuinely changed headers object', () => {
    const { store, mount } = renderProvider({
      connection: { headers: { a: '1' } },
      children: null,
    });

    act(() => mount({ connection: { headers: { a: '2' } }, children: null }));

    expect(store().getState().headers).toEqual({ a: '2' });
  });

  // The bug the prop removal fixed: rerendering with the same value passes even
  // against the old implementation, so the typed edit has to happen in between.
  it('never clobbers a typed document when defaultQuery changes', () => {
    const { store, mount } = renderProvider({
      defaults: { query: '{ first }' },
      children: null,
    });

    act(() => store().getState().setQuery('{ typed }'));
    act(() => mount({ defaults: { query: '{ second }' }, children: null }));

    expect(store().getState().query).toBe('{ typed }');
  });

  it('leaves a loaded schema alone when the prop goes undefined', () => {
    const { store, mount } = renderProvider({ connection: { schema: schemaA }, children: null });

    act(() => mount({ connection: { schema: undefined }, children: null }));

    expect(store().getState().schema).toBe(schemaA);
  });

  it('marks a changed schema prop as connected', () => {
    const { store, mount } = renderProvider({ connection: { schema: schemaA }, children: null });

    act(() => mount({ connection: { schema: schemaB }, children: null }));

    expect(store().getState().schema).toBe(schemaB);
    expect(store().getState().schemaStatus).toBe('connected');
  });

  it('starts on the documents, run and view a host gives', () => {
    const { store } = renderProvider({
      defaults: {
        documents: [{ query: '{ a }' }, { title: 'Second', query: '{ b }' }],
        run: { response: '{"data":{"a":1}}', durationMs: 12 },
        view: 'compose',
        preflightEnabled: true,
      },
      // A stored choice would win over the seeded one.
      setup: { persist: false },
      children: null,
    });

    const state = store().getState();
    expect(state.documents.map(document => document.title ?? document.query)).toEqual([
      '{ a }',
      'Second',
    ]);
    expect(state.query).toBe('{ a }');
    expect(state.response).toBe('{"data":{"a":1}}');
    expect(state.view).toBe('compose');
    expect(state.preflightEnabled).toBe(true);
  });

  it('follows changed data and ignores a fresh object with the same entries', () => {
    const collections = [{ id: 'c', name: 'C', operations: [] }];
    const { store, mount } = renderProvider({ data: { collections }, children: null });

    const writes: unknown[] = [];
    store().subscribe(state => writes.push(state.data));
    act(() => mount({ data: { collections }, children: null }));
    expect(writes).toHaveLength(0);

    act(() => mount({ data: { collections, permissions: { readOnly: true } }, children: null }));
    expect(store().getState().data.permissions?.readOnly).toBe(true);
  });

  it('uses a provided store instead of creating one', () => {
    const provided = createTestStore({ query: '{ provided }' });
    const { store } = renderProvider({ store: provided, children: null });

    expect(store()).toBe(provided);
  });

  it('keeps settings apart when storage keys differ', () => {
    const values = new Map<string, string>();
    const storage: StateStorage = {
      getItem: name => values.get(name) ?? null,
      setItem: (name, value) => {
        values.set(name, value);
      },
      removeItem: name => {
        values.delete(name);
      },
    };

    const { store } = renderProvider({
      setup: { persist: true, storage, storageKey: 'apiary-a' },
      children: null,
    });
    renderProvider({
      setup: { persist: true, storage, storageKey: 'apiary-b' },
      children: null,
    });

    act(() => store().getState().setObjectFieldInsertionMode('bare'));

    expect(values.get('apiary-a')).toContain('bare');
    expect(values.get('apiary-b')).toBeUndefined();
  });
});
