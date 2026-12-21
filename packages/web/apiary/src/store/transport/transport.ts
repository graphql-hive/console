import {
  defaultFieldResolver,
  isEnumType,
  isListType,
  isNonNullType,
  isScalarType,
  parse,
  type GraphQLFieldResolver,
  type GraphQLOutputType,
  type GraphQLSchema,
  type GraphQLTypeResolver,
} from 'graphql';
import { normalizedExecutor } from '@graphql-tools/executor';
import { buildHTTPExecutor } from '@graphql-tools/executor-http';
import {
  mergeIncrementalResult,
  type ExecutionResult as ToolsExecutionResult,
} from '@graphql-tools/utils';
import { operationKind } from '../execution/operation-kind';
import type { CreateTransportOptions, ExecutionResult, HttpExchange, Transport } from './types';
import { createWebSocketTransport } from './ws-transport';

/**
 * Sentinel endpoint that runs operations in-process against the loaded schema
 * instead of over HTTP. Used where there is no server to reach (e.g. the static
 * GitHub Pages build), so the play button still works offline.
 */
export const LOCAL_ENDPOINT = 'local';

const isAsyncIterable = <T>(value: unknown): value is AsyncIterable<T> =>
  typeof value === 'object' && value !== null && Symbol.asyncIterator in value;

/**
 * Wraps a single buildHTTPExecutor. One fetch-based executor handles JSON,
 * multipart incremental delivery (@defer/@stream), and SSE subscriptions,
 * normalized to an async iterable.
 */
const createHTTPTransport = ({
  endpoint,
  headers = {},
  fetch,
  credentials,
  timeoutMs,
  useGetForQueries,
  subscriptionProtocol = 'sse',
  subscriptionsEndpoint,
}: Omit<CreateTransportOptions, 'schema'>): Transport => {
  let onExchange: ((exchange: HttpExchange) => void) | undefined;

  // Resolved per call, so a fetch swapped in later (a test double) is the one used.
  const base =
    fetch ?? ((...args: Parameters<typeof globalThis.fetch>) => globalThis.fetch(...args));

  // The executor hides the Response, so the status and headers are read on the way through.
  // The executor also turns a request that never got an answer into an error result, so the
  // rejection is kept and thrown again once the executor is done.
  const failures: unknown[] = [];
  const reporting: typeof globalThis.fetch = async (input, init) => {
    const response = await base(input, init).catch((error: unknown) => {
      failures.push(error);
      throw error;
    });
    onExchange?.({
      status: response.status,
      requestHeaders: Object.fromEntries(new Headers(init?.headers).entries()),
      responseHeaders: Object.fromEntries(response.headers.entries()),
    });
    return response;
  };

  // headers as a function reapplies them per attempt; retry left unset so there
  // is no auto-retry (avoids the header-drop bug; never re-fires mutations).
  const executorFor = (url: string) =>
    buildHTTPExecutor({
      endpoint: url,
      headers: () => headers,
      fetch: reporting,
      credentials,
      useGETForQueries: useGetForQueries,
      // A subscription stays open for as long as it is listened to.
      timeout: ({ operationType }) => (operationType === 'subscription' ? undefined : timeoutMs),
    });
  const executor = executorFor(endpoint);
  const streamExecutor =
    subscriptionProtocol === 'graphql-sse' && subscriptionsEndpoint
      ? executorFor(subscriptionsEndpoint)
      : undefined;

  return {
    async *execute(request, options) {
      const subscribing = operationKind(request.query, request.operationName) === 'subscription';
      if (subscribing && (subscriptionProtocol === 'ws' || subscriptionProtocol === 'legacy-ws')) {
        yield* createWebSocketTransport({
          endpoint,
          headers,
          legacy: subscriptionProtocol === 'legacy-ws',
        }).execute(request, options);
        return;
      }

      onExchange = options?.onExchange;
      failures.length = 0;
      const outcome = await (subscribing && streamExecutor ? streamExecutor : executor)({
        document: parse(request.query),
        variables: request.variables,
        operationName: request.operationName,
        extensions: request.extensions,
        signal: options?.signal,
      });
      if (failures.length > 0 && !options?.signal?.aborted) throw failures[0];

      if (isAsyncIterable<ExecutionResult>(outcome)) {
        yield* outcome;
      } else {
        yield outcome as ExecutionResult;
      }
    },
  };
};

/**
 * Runs operations in-process against an in-memory schema. normalizedExecutor is
 * the same primitive graphql-yoga uses, so query/mutation/subscription and
 * @defer/@stream incremental delivery all normalize to the same async iterable
 * the HTTP transport yields, minus the network hop.
 */
// Which event of a mock subscription an object belongs to, carried down so each event differs.
const TURN = Symbol('mock event');

type Turned = { [TURN]?: number };

// A made-up value of the field's type, for a schema with nothing behind it. `turn` is 0 for a
// query and counts up over a subscription's events, so no two events in a row are the same.
const mockValue = (type: GraphQLOutputType, name: string, turn: number): unknown => {
  if (isNonNullType(type)) return mockValue(type.ofType, name, turn);
  if (isListType(type)) {
    return [mockValue(type.ofType, name, turn), mockValue(type.ofType, name, turn)];
  }
  if (isEnumType(type)) {
    const values = type.getValues();
    return values[turn % Math.max(values.length, 1)]?.value;
  }
  if (!isScalarType(type)) return { [TURN]: turn };
  if (type.name === 'Int') return 42 + turn;
  if (type.name === 'Float') return 4.2 + turn;
  if (type.name === 'Boolean') return turn % 2 === 0;
  if (type.name === 'ID') return `${name}-${turn + 1}`;
  return turn === 0 ? name : `${name} ${turn + 1}`;
};

export const mockFieldResolver: GraphQLFieldResolver<unknown, unknown> = (
  source,
  args,
  context,
  info,
) => {
  const own: unknown = defaultFieldResolver(source, args, context, info);
  if (own !== undefined) return own;
  const turn = (source as Turned | null | undefined)?.[TURN] ?? 0;
  return mockValue(info.returnType, info.fieldName, turn);
};

export const mockTypeResolver: GraphQLTypeResolver<unknown, unknown> = (
  _value,
  _context,
  info,
  abstract,
) => info.schema.getPossibleTypes(abstract)[0]?.name;

const MOCK_EVENT_GAP_MS = 2000;

// A mock subscription has no source of events, so it sends an empty one right away and then one
// every two seconds until it is stopped. The mock field resolver fills each of them.
const mockEvents = (signal: AbortSignal | undefined) =>
  async function* () {
    for (let turn = 0; !signal?.aborted; turn += 1) {
      yield { [TURN]: turn };
      await new Promise<void>(resolve => {
        const done = () => {
          clearTimeout(timer);
          signal?.removeEventListener('abort', done);
          resolve();
        };
        const timer = setTimeout(done, MOCK_EVENT_GAP_MS);
        signal?.addEventListener('abort', done);
      });
    }
  };

const createLocalTransport = ({
  schema,
  mock = false,
}: {
  schema?: GraphQLSchema;
  /** Answers with made-up data where the schema has nothing to resolve a field with. */
  mock?: boolean;
}): Transport => ({
  async *execute(request, options) {
    // Fail loudly rather than degrade to an HTTP fetch of the 'local' sentinel.
    if (!schema) {
      throw new Error(
        'Local execution requires a loaded schema. Pass a schema, or connect to an endpoint.',
      );
    }
    const outcome = await normalizedExecutor({
      schema,
      document: parse(request.query),
      variableValues: request.variables,
      operationName: request.operationName,
      signal: options?.signal,
      ...(mock
        ? {
            fieldResolver: mockFieldResolver,
            typeResolver: mockTypeResolver,
            subscribeFieldResolver: mockEvents(options?.signal),
          }
        : {}),
    });

    if (!isAsyncIterable<ExecutionResult>(outcome)) {
      yield outcome as ExecutionResult;
      return;
    }

    // buildHTTPExecutor merges incremental payloads for us; normalizedExecutor
    // yields raw patches, so match it here rather than in every caller.
    // Accumulator is graphql-tools' stricter result type, which the merge
    // helper requires and which widens back to ours on the way out.
    let merged: ToolsExecutionResult | null = null;
    let started = false;

    for await (const part of outcome) {
      if (!started) {
        started = true;
        // Only incremental delivery marks payloads with hasNext. Subscription
        // events are independent and must not be merged (errors would stack).
        if (part.hasNext !== undefined) merged = {};
      }

      if (merged) {
        mergeIncrementalResult({
          incrementalResult: part,
          executionResult: merged,
        });
        yield merged;
      } else {
        yield part;
      }
    }
  },
});

/**
 * Picks a transport by endpoint. The local sentinel always runs in-process (and
 * errors if no schema is loaded); anything else goes over HTTP. Keying on the
 * sentinel, not on schema-presence, means a real endpoint stays on HTTP even
 * after introspection loads a schema into state.
 */
export const createTransport = ({
  endpoint,
  schema,
  headers,
  mock,
  ...http
}: CreateTransportOptions): Transport =>
  mock || endpoint === LOCAL_ENDPOINT
    ? createLocalTransport({ schema, mock })
    : createHTTPTransport({ endpoint, headers, ...http });
