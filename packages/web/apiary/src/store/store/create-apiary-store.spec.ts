import { buildSchema } from 'graphql';
import { describe, expect, it, vi } from 'vitest';
import type { CreateTransportOptions, Transport } from '../transport/types';
import { createApiaryStore } from './create-apiary-store';

const DEFAULT_ENDPOINT = 'http://localhost:4000/graphql';

const testSchema = buildSchema(`type Query { hello: String }`);

const stubTransport = (): Transport => ({
  execute: () =>
    (async function* () {
      yield await Promise.resolve({ data: {} });
    })(),
});

describe('createApiaryStore initialState', () => {
  it('seeds the keys a host owns', () => {
    const state = createApiaryStore({
      initialState: {
        endpoint: 'https://api.example.com/graphql',
        providedHeaders: { authorization: 'Bearer t' },
        headers: { custom: [{ name: 'x-mine', value: '1', enabled: true }] },
        query: '{ seeded }',
        variables: '{ id: 1 }',
        settings: { showFieldTypes: true, objectFieldInsertionMode: 'bare' },
      },
    }).getState();

    expect(state.endpoint).toBe('https://api.example.com/graphql');
    expect(state.providedHeaders).toEqual({ authorization: 'Bearer t' });
    expect(state.customHeaders).toHaveLength(1);
    expect(state.query).toBe('{ seeded }');
    expect(state.variables).toBe('{ id: 1 }');
    expect(state.showFieldTypes).toBe(true);
    expect(state.objectFieldInsertionMode).toBe('bare');
  });

  it('leaves defaults alone when a key is present but undefined', () => {
    const state = createApiaryStore({
      initialState: { endpoint: undefined, query: undefined },
    }).getState();

    expect(state.endpoint).toBe(DEFAULT_ENDPOINT);
    expect(state.query).toBe('');
  });

  it('marks a seeded schema as connected', () => {
    const state = createApiaryStore({
      initialState: { schema: testSchema },
    }).getState();

    expect(state.schema).toBe(testSchema);
    expect(state.schemaStatus).toBe('connected');
  });

  it('stays idle when no schema is seeded', () => {
    expect(createApiaryStore().getState().schemaStatus).toBe('idle');
  });
});

describe('createApiaryStore transport', () => {
  // Memoizing this at construction would pass every other test here and ship a
  // connection bar where editing the endpoint changes nothing.
  it('rebuilds per call so endpoint and header edits take effect', () => {
    const factory = vi.fn<(options: CreateTransportOptions) => Transport>(stubTransport);
    const store = createApiaryStore({ transport: factory });

    store.getState().getTransport();
    store.getState().setEndpoint('https://b.example.com/graphql');
    store.getState().setCustomHeaders([{ name: 'a', value: '1', enabled: true }]);
    store.getState().getTransport();

    expect(factory).toHaveBeenCalledTimes(2);
    expect(factory.mock.calls[0]?.[0]).toMatchObject({
      endpoint: DEFAULT_ENDPOINT,
    });
    expect(factory.mock.calls[1]?.[0]).toMatchObject({
      endpoint: 'https://b.example.com/graphql',
      headers: { a: '1' },
    });
  });

  it('hands the factory the seeded schema and fetch', () => {
    const factory = vi.fn<(options: CreateTransportOptions) => Transport>(stubTransport);
    const customFetch = vi.fn<typeof globalThis.fetch>();

    createApiaryStore({
      transport: factory,
      fetch: customFetch,
      initialState: { schema: testSchema },
    })
      .getState()
      .getTransport();

    expect(factory.mock.calls[0]?.[0]).toMatchObject({
      schema: testSchema,
      fetch: customFetch,
    });
  });

  it('lets per-call overrides beat store state', () => {
    const factory = vi.fn<(options: CreateTransportOptions) => Transport>(stubTransport);

    createApiaryStore({ transport: factory })
      .getState()
      .getTransport({ endpoint: 'https://one-off.example.com/graphql' });

    expect(factory.mock.calls[0]?.[0]).toMatchObject({
      endpoint: 'https://one-off.example.com/graphql',
    });
  });

  it('returns a static transport as-is', () => {
    const transport = stubTransport();

    expect(createApiaryStore({ transport }).getState().getTransport()).toBe(transport);
  });

  it('execute runs through the injected transport', async () => {
    const execute = vi.fn<Transport['execute']>(() =>
      (async function* () {
        yield await Promise.resolve({ data: { ok: true } });
      })(),
    );
    const store = createApiaryStore({ transport: { execute } });
    store.getState().setQuery('{ ok }');

    await store.getState().execute();

    expect(execute).toHaveBeenCalledTimes(1);
    expect(JSON.parse(store.getState().response)).toEqual({
      data: { ok: true },
    });
  });
});
