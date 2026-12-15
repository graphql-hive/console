import {
  mergeEnvironment,
  parseEnvironment,
  withEnvironment,
  withEnvironmentDeep,
} from '../../execution/environment';
import { operationKind } from '../../execution/operation-kind';
import { parseVariables } from '../../execution/parse-variables';
import type { PreflightLog } from '../../execution/preflight';
import { runRequest } from '../../execution/run-request';
import { sentHeaders } from '../../execution/sent-headers';
import type { AppSliceCreator } from '../../store/types';
import type { ExecutionSlice, RecentRun } from './types';

const RECENT_RUNS = 20;

const DEFAULT_ENDPOINT = 'http://localhost:4000/graphql';

export const createExecutionSlice: AppSliceCreator<ExecutionSlice> = (set, get) => {
  let controller: AbortController | null = null;
  let answerPrompt: ((value: string | null) => void) | undefined;

  // Runs the script and writes what it changed back to Env variables. Undefined when it was stopped.
  const runPreflight = async (signal: AbortSignal, test: boolean) => {
    const { preflightScript, environment, runPreflightScript } = get();
    const started = performance.now();
    const log = (entry: Omit<PreflightLog, 'at'>) =>
      set(state => ({ preflightLogs: [...state.preflightLogs, { at: Date.now(), ...entry }] }));

    set({
      preflight: { state: 'running', test },
      preflightLogs: [{ at: Date.now(), level: 'system', message: 'Preflight started' }],
    });

    const outcome = await runPreflightScript(preflightScript, {
      environment: parseEnvironment(environment),
      signal,
      onLog: log,
      prompt: request =>
        new Promise(resolve => {
          answerPrompt = resolve;
          set({ preflightPrompt: request });
        }),
    });

    const durationMs = Math.round(performance.now() - started);
    if (signal.aborted) {
      set({ preflight: { state: 'stopped', test, durationMs }, preflightPrompt: undefined });
      return undefined;
    }

    if (!outcome.ok) {
      log({ level: 'system', message: `Preflight failed after ${durationMs} ms` });
      set({ preflight: { state: 'failed', test, durationMs } });
      return outcome;
    }

    log({ level: 'system', message: `Preflight finished in ${durationMs} ms` });
    set(state => ({
      preflight: { state: 'passed', test, durationMs },
      environment: mergeEnvironment(state.environment, outcome.environment),
    }));
    return outcome;
  };

  return {
    endpoint: DEFAULT_ENDPOINT,
    providedHeaders: {},
    providedHeadersOff: [],
    customHeaders: [],
    status: 'idle',
    response: '',
    error: undefined,
    errorKind: undefined,
    durationMs: undefined,
    exchange: undefined,
    subscription: undefined,
    events: [],
    subscriptionStartedAt: undefined,
    recentRuns: [],
    queryPlanFullScreen: false,
    environment: '',
    environmentOpen: false,
    mock: false,
    preflightScript: '',
    preflightEnabled: false,
    preflightOpen: false,
    preflight: undefined,
    preflightLogs: [],
    preflightPrompt: undefined,

    clearEvents: () => set({ events: [] }),
    setQueryPlanFullScreen: queryPlanFullScreen => set({ queryPlanFullScreen }),
    setEnvironment: environment => set({ environment }),
    setEnvironmentOpen: environmentOpen => set({ environmentOpen }),
    setMock: mock => set({ mock }),
    setPreflightScript: preflightScript => set({ preflightScript }),
    setPreflightEnabled: preflightEnabled => set({ preflightEnabled }),
    setPreflightOpen: preflightOpen => set({ preflightOpen }),

    answerPreflightPrompt: value => {
      const answer = answerPrompt;
      answerPrompt = undefined;
      set({ preflightPrompt: undefined });
      if (value === null) get().cancel();
      else answer?.(value);
    },

    testPreflight: async () => {
      controller?.abort();
      controller = new AbortController();
      await runPreflight(controller.signal, true);
    },
    setEndpoint: endpoint => set({ endpoint }),
    setProvidedHeaders: providedHeaders => set({ providedHeaders }),
    setProvidedHeaderEnabled: (name, enabled) =>
      set(state => {
        const others = state.providedHeadersOff.filter(off => off !== name);
        return { providedHeadersOff: enabled ? others : [...others, name] };
      }),
    setCustomHeaders: customHeaders => set({ customHeaders }),

    cancel: () => {
      controller?.abort();
      controller = null;
      answerPrompt = undefined;
      set(state => ({
        status: 'idle',
        subscription: state.subscription === 'listening' ? 'stopped' : state.subscription,
        preflightPrompt: undefined,
      }));
    },

    execute: async () => {
      // Abort first, so a run rejected for bad variables still cancels the
      // previous one rather than leaving it streaming over the error.
      controller?.abort();
      controller = new AbortController();
      const { signal } = controller;

      let started = performance.now();

      const { query, variables, operationName, getTransport, endpoint } = get();
      const headers = sentHeaders(get());
      const subscribing = operationKind(query, operationName) === 'subscription';
      const scripted = get().preflightEnabled && get().preflightScript.trim() !== '';

      set({
        status: 'fetching',
        error: undefined,
        errorKind: undefined,
        durationMs: undefined,
        exchange: undefined,
        response: '',
        subscription: subscribing ? 'listening' : undefined,
        subscriptionStartedAt: subscribing ? Date.now() : undefined,
        events: [],
        // A run without the script leaves nothing of the last one behind.
        ...(scripted ? {} : { preflight: undefined, preflightLogs: [] }),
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

      // The script runs first: it can write env variables and headers the request then uses.
      let scriptHeaders: Record<string, string> = {};
      if (scripted) {
        const preflight = await runPreflight(signal, false);
        if (!preflight) return;
        if (!preflight.ok) {
          set({
            status: 'error',
            error: preflight.error,
            errorKind: 'not-sent',
            subscription: undefined,
          });
          return;
        }
        scriptHeaders = preflight.headers;
        started = performance.now();
      }

      const values = parseEnvironment(get().environment);

      const outcome = await runRequest(
        getTransport({
          endpoint: withEnvironment(endpoint, values),
          headers: { ...withEnvironmentDeep(headers, values), ...scriptHeaders },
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

      // Written with the last state of the run, so a finished run is one change to the store.
      const recorded = (state: ExecutionSlice): Pick<ExecutionSlice, 'recentRuns'> => {
        const run: RecentRun = {
          at: Date.now(),
          name: operationName,
          query,
          variables,
          status: state.exchange?.status,
          durationMs: state.durationMs,
          failed: outcome === 'error',
        };
        return { recentRuns: [run, ...state.recentRuns].slice(0, RECENT_RUNS) };
      };

      if (outcome === 'completed') {
        set(state => ({
          status: 'idle',
          subscription: state.subscription === 'listening' ? 'disconnected' : state.subscription,
          ...recorded(state),
        }));
      } else if (outcome !== 'aborted' || subscribing) {
        set(recorded);
      }
    },
  };
};
