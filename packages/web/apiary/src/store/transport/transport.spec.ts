import { buildSchema, GraphQLInt, GraphQLObjectType, GraphQLSchema, GraphQLString } from 'graphql';
import { beforeEach, describe, expect, it, vi } from 'vitest';

type BuildHTTPExecutorOptions = {
  endpoint: string;
  headers?: () => Record<string, string>;
  retry?: number;
  fetch?: typeof globalThis.fetch;
  timeout?: (request: { operationType: string }) => number | undefined;
};

const { buildHTTPExecutorMock, webSocketMock } = vi.hoisted(() => ({
  buildHTTPExecutorMock: vi.fn<(options: BuildHTTPExecutorOptions) => unknown>(),
  webSocketMock: vi.fn<(options: { legacy?: boolean }) => unknown>(),
}));

vi.mock('./ws-transport', () => ({ createWebSocketTransport: webSocketMock }));

vi.mock('@graphql-tools/executor-http', () => ({
  buildHTTPExecutor: buildHTTPExecutorMock,
}));

const { createTransport, LOCAL_ENDPOINT } = await import('./transport');

const collect = async (iterable: AsyncIterable<unknown>) => {
  const out: unknown[] = [];
  for await (const value of iterable) out.push(value);
  return out;
};

describe('createTransport', () => {
  beforeEach(() => {
    buildHTTPExecutorMock.mockReset();
  });

  it('normalizes a single result into one yielded value', async () => {
    buildHTTPExecutorMock.mockReturnValue(() => Promise.resolve({ data: { ok: true } }));
    const transport = createTransport({ endpoint: 'http://localhost/graphql' });

    const results = await collect(transport.execute({ query: '{ ok }' }));

    expect(results).toEqual([{ data: { ok: true } }]);
  });

  it('passes an async iterable through (subscriptions / incremental)', async () => {
    buildHTTPExecutorMock.mockReturnValue(() =>
      Promise.resolve(
        (async function* () {
          yield await Promise.resolve({ data: { n: 1 } });
          yield await Promise.resolve({ data: { n: 2 } });
        })(),
      ),
    );
    const transport = createTransport({
      endpoint: 'http://localhost/graphql',
      subscriptionProtocol: 'sse',
    });

    const results = await collect(transport.execute({ query: 'subscription { n }' }));

    expect(results).toEqual([{ data: { n: 1 } }, { data: { n: 2 } }]);
  });

  it('builds the executor with the request settings, a headers function and no retry', () => {
    buildHTTPExecutorMock.mockReturnValue(() => Promise.resolve({}));
    createTransport({
      endpoint: 'http://localhost/graphql',
      headers: { a: '1' },
      credentials: 'include',
      useGetForQueries: true,
    });

    const options = buildHTTPExecutorMock.mock.calls[0]?.[0];
    expect(options?.endpoint).toBe('http://localhost/graphql');
    expect(typeof options?.headers).toBe('function');
    expect(options?.headers?.()).toEqual({ a: '1' });
    expect(options?.retry).toBeUndefined();
    expect(options).toMatchObject({ credentials: 'include', useGETForQueries: true });
  });

  it('gives a query the timeout and a subscription none, since it stays open', () => {
    buildHTTPExecutorMock.mockReturnValue(() => Promise.resolve({}));
    createTransport({ endpoint: 'http://localhost/graphql', timeoutMs: 3000 });

    const timeout = buildHTTPExecutorMock.mock.calls[0]?.[0].timeout;
    expect(timeout?.({ operationType: 'query' })).toBe(3000);
    expect(timeout?.({ operationType: 'subscription' })).toBeUndefined();
  });

  it.each([
    ['ws', false],
    ['legacy-ws', true],
  ] as const)(
    'sends a subscription over a WebSocket for %s',
    async (subscriptionProtocol, legacy) => {
      buildHTTPExecutorMock.mockReturnValue(() => Promise.resolve({ data: { viaHttp: true } }));
      webSocketMock.mockReset().mockReturnValue({
        async *execute() {
          yield await Promise.resolve({ data: { n: 1 } });
        },
      });
      const transport = createTransport({
        endpoint: 'http://localhost/graphql',
        subscriptionProtocol,
      });

      expect(await collect(transport.execute({ query: 'subscription { n }' }))).toEqual([
        { data: { n: 1 } },
      ]);
      expect(webSocketMock.mock.calls[0]?.[0].legacy).toBe(legacy);

      expect(await collect(transport.execute({ query: '{ viaHttp }' }))).toEqual([
        { data: { viaHttp: true } },
      ]);
      expect(webSocketMock).toHaveBeenCalledTimes(1);
    },
  );

  it.each([
    [undefined, 'http://localhost/graphql/'],
    ['http://localhost/graphql/stream', 'http://localhost/graphql/stream'],
  ])(
    'sends a graphql-sse subscription to the subscriptions endpoint, or the endpoint without one (%s)',
    async (subscriptionsEndpoint, expected) => {
      buildHTTPExecutorMock.mockImplementation(
        ({ endpoint }) =>
          () =>
            Promise.resolve({ data: { endpoint } }),
      );
      const transport = createTransport({
        endpoint: 'http://localhost/graphql/',
        subscriptionProtocol: 'graphql-sse',
        subscriptionsEndpoint,
      });

      expect(await collect(transport.execute({ query: 'subscription { n }' }))).toEqual([
        { data: { endpoint: expected } },
      ]);
      expect(await collect(transport.execute({ query: '{ n }' }))).toEqual([
        { data: { endpoint: 'http://localhost/graphql/' } },
      ]);
    },
  );

  it('reports the status and the headers each way through the fetch it gives the executor', async () => {
    const customFetch = vi.fn<typeof globalThis.fetch>(() =>
      Promise.resolve(new Response('{}', { status: 401, headers: { 'x-trace-id': 'abc' } })),
    );
    buildHTTPExecutorMock.mockImplementation(options => async () => {
      await options.fetch?.('http://localhost/graphql', { headers: { authorization: 'token' } });
      return { data: null };
    });
    const onExchange = vi.fn();
    const transport = createTransport({ endpoint: 'http://localhost/graphql', fetch: customFetch });

    await collect(transport.execute({ query: '{ ok }' }, { onExchange }));

    expect(customFetch).toHaveBeenCalledTimes(1);
    expect(onExchange).toHaveBeenCalledWith({
      status: 401,
      requestHeaders: { authorization: 'token' },
      responseHeaders: expect.objectContaining({ 'x-trace-id': 'abc' }),
    });
  });
});

// A tiny in-memory schema with resolvers, so the local transport runs the real
// normalizedExecutor (not the mocked HTTP executor) end to end.
const localSchema = new GraphQLSchema({
  query: new GraphQLObjectType({
    name: 'Query',
    fields: {
      hello: { type: GraphQLString, resolve: () => 'world' },
      add: {
        type: GraphQLInt,
        args: { a: { type: GraphQLInt }, b: { type: GraphQLInt } },
        resolve: (_source, { a, b }: { a: number; b: number }) => a + b,
      },
    },
  }),
});

describe('createTransport (local executor)', () => {
  beforeEach(() => {
    buildHTTPExecutorMock.mockReset();
  });

  it('runs a query in-process against the schema, no HTTP', async () => {
    const transport = createTransport({
      endpoint: LOCAL_ENDPOINT,
      schema: localSchema,
    });

    const results = await collect(transport.execute({ query: '{ hello }' }));

    expect(results).toEqual([{ data: { hello: 'world' } }]);
    // The local path must never build the HTTP executor.
    expect(buildHTTPExecutorMock).not.toHaveBeenCalled();
  });

  it('answers with made-up data in mock mode, and sends nothing', async () => {
    const schema = buildSchema(`
      enum Size { SMALL, LARGE }
      interface Node { id: ID! }
      type Product implements Node { id: ID!, name: String, price: Int!, size: Size }
      type Query { node: Node, products: [Product!]! }
    `);
    const transport = createTransport({ endpoint: 'http://localhost/graphql', schema, mock: true });

    const results = await collect(
      transport.execute({
        query: '{ node { id ... on Product { name } } products { price size } }',
      }),
    );

    expect(results).toEqual([
      {
        data: {
          node: { id: 'id-1', name: 'name' },
          products: [
            { price: 42, size: 'SMALL' },
            { price: 42, size: 'SMALL' },
          ],
        },
      },
    ]);
    expect(buildHTTPExecutorMock).not.toHaveBeenCalled();
  });

  // normalizedExecutor yields raw @defer patches. Unmerged, the final value
  // would be the patch alone, with the initial data gone.
  it('merges incremental @defer payloads into a whole document', async () => {
    const transport = createTransport({
      endpoint: LOCAL_ENDPOINT,
      schema: localSchema,
    });

    const results = (await collect(
      transport.execute({ query: '{ add(a: 1, b: 2) ... @defer { hello } }' }),
    )) as { data?: Record<string, unknown>; hasNext?: boolean }[];

    expect(results.at(-1)?.data).toEqual({ add: 3, hello: 'world' });
  });

  it('errors clearly when the local sentinel has no schema', async () => {
    const transport = createTransport({ endpoint: LOCAL_ENDPOINT });

    // The local sentinel never degrades to an HTTP fetch of 'local'.
    await expect(collect(transport.execute({ query: '{ hello }' }))).rejects.toThrow(/schema/i);
    expect(buildHTTPExecutorMock).not.toHaveBeenCalled();
  });

  it('sends a mock subscription an event at once, and stops when it is aborted', async () => {
    const schema = buildSchema(`
      type Query { ok: Boolean }
      type Subscription { count: Int! }
    `);
    const transport = createTransport({ endpoint: 'http://localhost/graphql', schema, mock: true });
    const abort = new AbortController();

    const results: unknown[] = [];
    for await (const result of transport.execute(
      { query: 'subscription { count }' },
      { signal: abort.signal },
    )) {
      results.push(result);
      abort.abort();
    }

    expect(results).toEqual([{ data: { count: 42 } }]);
  });
});
