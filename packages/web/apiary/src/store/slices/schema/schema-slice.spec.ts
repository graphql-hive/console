import { buildSchema, introspectionFromSchema } from 'graphql';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type * as TransportModule from '../../transport/transport';
import type { ExecutionResult, Transport } from '../../transport/types';

const { executeMock } = vi.hoisted(() => ({
  executeMock: vi.fn<Transport['execute']>(),
}));

vi.mock('../../transport/transport', async importOriginal => {
  const actual = await importOriginal<typeof TransportModule>();

  return {
    ...actual,
    // Real transport for the local sentinel, mocked for HTTP.
    createTransport: (options: { endpoint: string }) =>
      options.endpoint === actual.LOCAL_ENDPOINT
        ? actual.createTransport(options)
        : { execute: executeMock },
  };
});

const { createApiaryStore } = await import('../../store/create-apiary-store');
const { LOCAL_ENDPOINT } = await import('../../transport/transport');

const iterableOf = (...results: ExecutionResult[]): AsyncIterable<ExecutionResult> =>
  (async function* () {
    for (const result of results) yield await Promise.resolve(result);
  })();

const testSchema = buildSchema(`
  type Query {
    hello: String
  }
`);

describe('schema slice', () => {
  beforeEach(() => {
    executeMock.mockReset();
  });

  it('builds a client schema from an introspection result', async () => {
    executeMock.mockReturnValue(iterableOf({ data: introspectionFromSchema(testSchema) }));
    const store = createApiaryStore();

    await store.getState().connect();

    expect(store.getState().schemaStatus).toBe('connected');
    expect(store.getState().schemaError).toBeUndefined();
    expect(store.getState().schema?.getQueryType()?.getFields().hello).toBeDefined();
  });

  it('asks through the host transport, with env values filled in and never mocked', async () => {
    executeMock.mockReturnValue(iterableOf({ data: introspectionFromSchema(testSchema) }));
    const asked: unknown[] = [];
    const store = createApiaryStore({
      transport: options => {
        asked.push({ endpoint: options.endpoint, headers: options.headers, mock: options.mock });
        return { execute: executeMock };
      },
    });
    store.setState({
      mock: true,
      environment: 'host=example.com\ntoken=abc',
      endpoint: 'https://{{host}}/graphql',
      customHeaders: [{ name: 'authorization', value: 'Bearer {{token}}', enabled: true }],
    });

    await store.getState().connect();

    expect(asked).toEqual([
      {
        endpoint: 'https://example.com/graphql',
        headers: { authorization: 'Bearer abc' },
        mock: false,
      },
    ]);
    expect(store.getState().schemaStatus).toBe('connected');
  });

  it('moves through connecting on the way to connected', async () => {
    executeMock.mockReturnValue(iterableOf({ data: introspectionFromSchema(testSchema) }));
    const store = createApiaryStore();
    const seen: string[] = [];
    store.subscribe(state => seen.push(state.schemaStatus));

    await store.getState().connect();

    expect(seen).toEqual(['connecting', 'connected']);
  });

  it('joins GraphQL errors into schemaError', async () => {
    executeMock.mockReturnValue(
      iterableOf({ errors: [{ message: 'nope' }, { message: 'also nope' }] }),
    );
    const store = createApiaryStore();

    await store.getState().connect();

    expect(store.getState().schemaStatus).toBe('error');
    expect(store.getState().schemaError).toBe('nope; also nope');
    expect(store.getState().schema).toBeUndefined();
  });

  it('errors when the endpoint yields nothing', async () => {
    executeMock.mockReturnValue(iterableOf());
    const store = createApiaryStore();

    await store.getState().connect();

    expect(store.getState().schemaStatus).toBe('error');
    expect(store.getState().schemaError).toBe('No response from endpoint.');
  });

  it('errors when the payload has no __schema', async () => {
    executeMock.mockReturnValue(iterableOf({ data: { notASchema: true } }));
    const store = createApiaryStore();

    await store.getState().connect();

    expect(store.getState().schemaStatus).toBe('error');
    expect(store.getState().schemaError).toBe('Introspection returned no schema.');
  });

  it('surfaces a transport failure as schemaError', async () => {
    executeMock.mockImplementation(() => {
      throw new Error('Failed to fetch');
    });
    const store = createApiaryStore();

    await store.getState().connect();

    expect(store.getState().schemaStatus).toBe('error');
    expect(store.getState().schemaError).toBe('Failed to fetch');
  });

  it('clears a previous schemaError when reconnecting', async () => {
    const store = createApiaryStore();
    executeMock.mockReturnValue(iterableOf());
    await store.getState().connect();
    expect(store.getState().schemaError).toBeDefined();

    executeMock.mockReturnValue(iterableOf({ data: introspectionFromSchema(testSchema) }));
    await store.getState().connect();

    expect(store.getState().schemaError).toBeUndefined();
  });

  // If introspection succeeded here it would replace the executable schema with
  // a resolver-less client copy, silently breaking local execution.
  it('leaves a loaded schema untouched when connecting at LOCAL_ENDPOINT', async () => {
    const store = createApiaryStore();
    store.getState().setEndpoint(LOCAL_ENDPOINT);
    store.getState().setSchema(testSchema);

    await store.getState().connect();

    expect(store.getState().schemaStatus).toBe('error');
    expect(store.getState().schemaError).toMatch(/schema/i);
    expect(store.getState().schema).toBe(testSchema);
    expect(executeMock).not.toHaveBeenCalled();
  });

  it('ignores an older introspection that resolves after a newer one', async () => {
    const stale = buildSchema(`type Query { stale: String }`);
    let release: () => void = () => undefined;
    const gate = new Promise<void>(resolve => {
      release = resolve;
    });

    executeMock
      .mockReturnValueOnce(
        (async function* () {
          await gate;
          yield { data: introspectionFromSchema(stale) };
        })(),
      )
      .mockReturnValueOnce(iterableOf({ data: introspectionFromSchema(testSchema) }));

    const store = createApiaryStore();
    const first = store.getState().connect();
    await store.getState().connect();
    release();
    await first;

    expect(store.getState().schema?.getQueryType()?.getFields()).toHaveProperty('hello');
    expect(store.getState().schemaStatus).toBe('connected');
  });

  it('keeps a schema the host sets while an introspection is on its way', async () => {
    let release: () => void = () => undefined;
    const gate = new Promise<void>(resolve => {
      release = resolve;
    });
    executeMock.mockReturnValueOnce(
      (async function* () {
        await gate;
        yield { data: introspectionFromSchema(buildSchema(`type Query { stale: String }`)) };
      })(),
    );

    const store = createApiaryStore();
    const connecting = store.getState().connect();
    store.getState().setSchema(testSchema);
    release();
    await connecting;

    expect(store.getState().schema).toBe(testSchema);
    expect(store.getState().schemaStatus).toBe('connected');
  });
});
