import { Kind, parse } from 'graphql';
import {
  parseEnvironment,
  withEnvironment,
  withEnvironmentDeep,
} from '../../execution/environment';
import { parseVariables } from '../../execution/parse-variables';
import { runRequest } from '../../execution/run-request';
import type { AppSliceCreator } from '../../store/types';
import type { ExecutionSlice } from './types';

const DEFAULT_ENDPOINT = 'http://localhost:4000/graphql';

const isSubscription = (query: string, operationName: string | undefined) => {
  try {
    const operations = parse(query).definitions.filter(
      definition => definition.kind === Kind.OPERATION_DEFINITION,
    );
    const operation =
      operations.find(candidate => candidate.name?.value === operationName) ?? operations[0];
    return operation?.operation === 'subscription';
  } catch {
    return false;
  }
};

export const createExecutionSlice: AppSliceCreator<ExecutionSlice> = (set, get) => {
  let controller: AbortController | null = null;

  return {
    endpoint: DEFAULT_ENDPOINT,
    headers: {},
    status: 'idle',
    response: '',
    error: undefined,
    errorKind: undefined,
    durationMs: undefined,
    exchange: undefined,
    subscription: undefined,
    events: [],
    environment: '',
    environmentOpen: false,
    mock: false,

    setEnvironment: environment => set({ environment }),
    setEnvironmentOpen: environmentOpen => set({ environmentOpen }),
    setMock: mock => set({ mock }),
    setEndpoint: endpoint => set({ endpoint }),
    setHeaders: headers => set({ headers }),

    cancel: () => {
      controller?.abort();
      controller = null;
      set(state => ({
        status: 'idle',
        subscription: state.subscription === 'listening' ? 'stopped' : state.subscription,
      }));
    },

    execute: async () => {
      // Abort first, so a run rejected for bad variables still cancels the
      // previous one rather than leaving it streaming over the error.
      controller?.abort();
      controller = new AbortController();
      const { signal } = controller;

      const started = performance.now();

      const { query, variables, operationName, getTransport, endpoint, headers, environment } =
        get();
      const values = parseEnvironment(environment);
      const subscribing = isSubscription(query, operationName);

      set({
        status: 'fetching',
        error: undefined,
        errorKind: undefined,
        durationMs: undefined,
        exchange: undefined,
        response: '',
        subscription: subscribing ? 'listening' : undefined,
        events: [],
      });

      const parsed = parseVariables(variables);
      if (!parsed.ok) {
        set({
          status: 'error',
          error: parsed.message,
          errorKind: 'not-sent',
          subscription: undefined,
        });
        return;
      }

      const outcome = await runRequest(
        getTransport({
          endpoint: withEnvironment(endpoint, values),
          headers: withEnvironmentDeep(headers, values),
        }),
        { query, variables: withEnvironmentDeep(parsed.value, values), operationName },
        signal,
        {
          onResult: result => {
            const response = JSON.stringify(result, null, 2);
            set(state => ({
              status: 'streaming',
              response,
              durationMs: Math.round(performance.now() - started),
              events: subscribing
                ? [{ at: Date.now(), result: response }, ...state.events]
                : state.events,
            }));
          },
          onError: error =>
            // A subscription that was already open lost its connection: its events stay.
            set(state =>
              subscribing && state.status === 'streaming'
                ? { status: 'idle', subscription: 'disconnected', error }
                : { status: 'error', error, errorKind: 'no-response' },
            ),
          onExchange: exchange => {
            if (!signal.aborted) set({ exchange });
          },
        },
      );

      if (outcome === 'completed') {
        set(state => ({
          status: 'idle',
          subscription: state.subscription === 'listening' ? 'disconnected' : state.subscription,
        }));
      }
    },
  };
};
