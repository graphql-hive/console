import type { GraphQLSchema } from 'graphql';

export type GraphQLRequest = {
  query: string;
  variables?: Record<string, unknown>;
  operationName?: string;
  extensions?: Record<string, unknown>;
};

export type ExecutionResult = {
  data?: unknown;
  errors?: readonly unknown[];
  extensions?: unknown;
  hasNext?: boolean;
  incremental?: readonly unknown[];
};

/** What went over the wire for a run: the status and the headers each way. */
export type HttpExchange = {
  status: number;
  requestHeaders: Record<string, string>;
  responseHeaders: Record<string, string>;
};

export type Transport = {
  /**
   * Yielded results may be a single accumulator mutated in place, so a caller
   * holding onto one across chunks must copy it.
   */
  execute: (
    request: GraphQLRequest,
    options?: {
      signal?: AbortSignal;
      /** Called once the endpoint answers. A transport with no HTTP exchange never calls it. */
      onExchange?: (exchange: HttpExchange) => void;
    },
  ) => AsyncIterable<ExecutionResult>;
};

export type CreateTransportOptions = {
  endpoint: string;
  schema?: GraphQLSchema;
  headers?: Record<string, string>;
  /** Swapped into the HTTP executor, for auth wrappers and test doubles. */
  fetch?: typeof globalThis.fetch;
  /** Run in-process against the schema and make up data where it has none. */
  mock?: boolean /** Whether cookies go with a request. The browser's default is `same-origin`. */;
  credentials?: RequestCredentials;
  /** Milliseconds a query or mutation may take. Subscriptions have no limit. */
  timeoutMs?: number;
  /** Send queries as GET. Mutations are always POST. */
  useGetForQueries?: boolean;
  /**
   * How subscriptions reach the endpoint: server-sent events, graphql-sse at its own address, or
   * one of the WebSocket protocols.
   */
  subscriptionProtocol?: SubscriptionProtocol;
  /** Where `graphql-sse` subscriptions go. The endpoint without one. */
  subscriptionsEndpoint?: string;
};

export type SubscriptionProtocol = 'sse' | 'graphql-sse' | 'ws' | 'legacy-ws';

export type TransportFactory = (options: CreateTransportOptions) => Transport;
