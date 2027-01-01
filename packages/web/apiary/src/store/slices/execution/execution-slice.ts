import { sentOperation } from '../../execution/active-operation';
import {
  mergeEnvironmentChanges,
  parseEnvironment,
  withEnvironment,
  withEnvironmentDeep,
} from '../../execution/environment';
import { isMock } from '../../execution/is-mock';
import { operationKind } from '../../execution/operation-kind';
import { parseExtensions, parseVariables } from '../../execution/parse-variables';
import type { PreflightLog } from '../../execution/preflight';
import { runRequest } from '../../execution/run-request';
import { sentHeaders } from '../../execution/sent-headers';
import type { AppSliceCreator } from '../../store/types';
import type { ExecutionSlice, RecentRun } from './types';

const RECENT_RUNS = 20;

const DEFAULT_ENDPOINT = 'http://localhost:4000/graphql';

/** How many of a subscription's events are kept. A stream left running would otherwise grow without end. */
export const EVENTS_KEPT = 500;

export const createExecutionSlice: AppSliceCreator<ExecutionSlice> = (set, get) => {
  let controller: AbortController | null = null;
  let answerPrompt: ((value: string | null) => void) | undefined;
  let answerApproval: ((approved: boolean | null) => void) | undefined;

  // Whether the script may run: always, unless the host asks for it to be reviewed first.
  const approved = (script: string) =>
    get().data.preflight?.requireApproval !== true ||
    script.trim() === '' ||
    get().preflightApprovedScript === script;
  // An ask that nothing waits for any more is answered with null, which approves nothing.
  const dropApproval = () => {
    const answer = answerApproval;
    answerApproval = undefined;
    if (get().preflightApproval) set({ preflightApproval: undefined });
    answer?.(null);
  };
  const askApproval = (script: string) => {
    dropApproval();
    return new Promise<boolean | null>(resolve => {
      answerApproval = resolve;
      set(state => ({
        preflightApproval: { script, changed: state.preflightApprovedScript !== undefined },
      }));
    });
  };

  const preflightInFront = {
    responseView: 'preflight',
    responseViewPicked: true,
    queryPlanFullScreen: false,
  } as const;

  // Stops the run before this one and makes this one the run the store shows.
  const takeOver = () => {
    controller?.abort();
    controller = new AbortController();
    answerPrompt = undefined;
    return controller.signal;
  };
  // A newer run has started. What this one still has to say is about a run nobody is looking at.
  const superseded = (signal: AbortSignal) => controller !== null && controller.signal !== signal;

  // Runs the script and writes what it changed back to Env variables. Undefined when it was stopped.
  const runPreflight = async (signal: AbortSignal, test: boolean) => {
    const { preflightScript, preflightDraft, environment, runPreflightScript } = get();
    // A Test is of what is in the editor. An operation runs what was saved.
    const script = test ? (preflightDraft ?? preflightScript) : preflightScript;
    const started = performance.now();
    const log = (entry: Omit<PreflightLog, 'at'>) => {
      if (superseded(signal)) return;
      set(state => ({ preflightLogs: [...state.preflightLogs, { at: Date.now(), ...entry }] }));
    };

    set({
      preflight: { state: 'running', test },
      preflightLogs: [{ at: Date.now(), level: 'system', message: 'Preflight started' }],
      preflightPrompt: undefined,
      // A Test is about the script, so its log comes to the front.
      ...(test ? preflightInFront : {}),
    });

    const before = parseEnvironment(environment);
    const outcome = await runPreflightScript(script, {
      environment: before,
      signal,
      onLog: log,
      prompt: request =>
        new Promise(resolve => {
          answerPrompt = resolve;
          set({ preflightPrompt: request });
        }),
    });

    const durationMs = Math.round(performance.now() - started);
    if (superseded(signal)) return undefined;
    if (signal.aborted) {
      set({ preflight: { state: 'stopped', test, durationMs }, preflightPrompt: undefined });
      return undefined;
    }

    if (!outcome.ok) {
      log({ level: 'system', message: `Preflight failed after ${durationMs} ms` });
      set({ preflight: { state: 'failed', test, durationMs }, ...preflightInFront });
      return outcome;
    }

    log({ level: 'system', message: `Preflight finished in ${durationMs} ms` });
    set(state => ({
      preflight: { state: 'passed', test, durationMs },
      environment: mergeEnvironmentChanges(state.environment, before, outcome.environment),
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
    mocked: undefined,
    subscription: undefined,
    events: [],
    eventsDropped: 0,
    subscriptionStartedAt: undefined,
    recentRuns: [],
    responseView: 'table',
    responseViewPicked: false,
    queryPlanFullScreen: false,
    environment: '',
    environmentOpen: false,
    mock: false,
    preflightScript: '',
    preflightDraft: undefined,
    preflightApprovedScript: undefined,
    preflightApproval: undefined,
    preflightEnabled: false,
    preflightOpen: false,
    preflight: undefined,
    preflightLogs: [],
    preflightPrompt: undefined,

    clearEvents: () => set({ events: [], eventsDropped: 0 }),
    setQueryPlanFullScreen: queryPlanFullScreen => set({ queryPlanFullScreen }),
    setEnvironment: environment => set({ environment }),
    setResponseView: responseView =>
      set(state => ({
        responseView,
        responseViewPicked: true,
        // Full screen belongs to the diagram.
        queryPlanFullScreen: responseView === 'plan' && state.queryPlanFullScreen,
      })),
    setEnvironmentOpen: environmentOpen => set({ environmentOpen }),
    setMock: mock => set({ mock }),
    setPreflightScript: preflightScript => set({ preflightScript }),
    setPreflightDraft: script =>
      set(state => ({ preflightDraft: script === state.preflightScript ? undefined : script })),
    savePreflight: () =>
      set(state =>
        state.preflightDraft === undefined
          ? {}
          : {
              preflightScript: state.preflightDraft,
              preflightDraft: undefined,
              // Editing a script you approved keeps it approved. One you have not reviewed stays
              // unreviewed: the rest of it is still someone else's.
              ...(state.data.preflight?.requireApproval === true && approved(state.preflightScript)
                ? { preflightApprovedScript: state.preflightDraft }
                : {}),
            },
      ),
    discardPreflight: () => set({ preflightDraft: undefined }),
    setPreflightEnabled: preflightEnabled => {
      const script = get().preflightScript;
      if (!preflightEnabled || approved(script)) {
        set({ preflightEnabled });
        return;
      }
      void askApproval(script).then(ok => {
        if (ok) set({ preflightEnabled: true });
      });
    },
    answerPreflightApproval: ok => {
      const answer = answerApproval;
      answerApproval = undefined;
      set(state => ({
        preflightApproval: undefined,
        ...(ok && state.preflightApproval
          ? { preflightApprovedScript: state.preflightApproval.script }
          : {}),
      }));
      answer?.(ok);
    },
    setPreflightOpen: preflightOpen => set({ preflightOpen }),

    answerPreflightPrompt: value => {
      const answer = answerPrompt;
      answerPrompt = undefined;
      set({ preflightPrompt: undefined });
      if (value === null) get().cancel();
      else answer?.(value);
    },

    testPreflight: async () => {
      const signal = takeOver();
      const { preflightScript, preflightDraft } = get();
      // A draft is the person's own change to a script they approved, so only the saved one is checked.
      if (!approved(preflightScript)) {
        const ok = await askApproval(preflightDraft ?? preflightScript);
        if (!ok || superseded(signal) || signal.aborted) return;
      }
      await runPreflight(signal, true);
    },
    setEndpoint: endpoint => set({ endpoint }),
    setSubscriptionsEndpoint: subscriptionsEndpoint => set({ subscriptionsEndpoint }),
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
      dropApproval();
      set(state => ({
        status: 'idle',
        subscription: state.subscription === 'listening' ? 'stopped' : state.subscription,
        preflightPrompt: undefined,
      }));
    },

    execute: async () => {
      // Abort first, so a run rejected for bad variables still cancels the
      // previous one rather than leaving it streaming over the error.
      const signal = takeOver();

      let started = performance.now();

      const {
        query,
        variables,
        extensions,
        operationName,
        cursor,
        getTransport,
        endpoint,
        subscriptionsEndpoint,
      } = get();
      const headers = sentHeaders(get(), get().headers);
      const sent = sentOperation({ query, operationName, cursor });
      const subscribing = operationKind(sent.query, sent.operationName) === 'subscription';
      const scripted = get().preflightEnabled && get().preflightScript.trim() !== '';

      set(state => ({
        // A subscription that starts shows its events until another view is picked.
        ...(subscribing && !state.subscription ? { responseViewPicked: false } : {}),
        status: 'fetching',
        error: undefined,
        errorKind: undefined,
        durationMs: undefined,
        exchange: undefined,
        mocked: isMock(state),
        response: '',
        subscription: subscribing ? 'listening' : undefined,
        subscriptionStartedAt: subscribing ? Date.now() : undefined,
        events: [],
        eventsDropped: 0,
        preflightPrompt: undefined,
        // A run without the script leaves nothing of the last one behind.
        ...(scripted ? {} : { preflight: undefined, preflightLogs: [] }),
      }));

      const parsed = parseVariables(variables);
      const parsedExtensions = parseExtensions(extensions);
      if (!parsed.ok || !parsedExtensions.ok) {
        set({
          status: 'error',
          error: !parsed.ok ? parsed.message : !parsedExtensions.ok ? parsedExtensions.message : '',
          errorKind: 'not-sent',
          subscription: undefined,
        });
        return;
      }

      // The script runs first: it can write env variables and headers the request then uses.
      let scriptHeaders: Record<string, string> = {};
      let runsScript = scripted;
      if (scripted && !approved(get().preflightScript)) {
        const ok = await askApproval(get().preflightScript);
        if (ok === null || superseded(signal) || signal.aborted) return;
        // Kept off: the operation still runs, without the script.
        if (!ok) {
          set({ preflightEnabled: false, preflight: undefined, preflightLogs: [] });
          runsScript = false;
        }
        started = performance.now();
      }
      if (runsScript) {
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
          subscriptionsEndpoint:
            subscriptionsEndpoint === undefined
              ? undefined
              : withEnvironment(subscriptionsEndpoint, values),
          headers: { ...withEnvironmentDeep(headers, values), ...scriptHeaders },
        }),
        {
          query: sent.query,
          variables: withEnvironmentDeep(parsed.value, values),
          operationName: sent.operationName,
          extensions: withEnvironmentDeep(parsedExtensions.value, values),
        },
        signal,
        {
          onResult: result => {
            const response = JSON.stringify(result, null, 2);
            set(state => {
              const next = {
                status: 'streaming' as const,
                response,
                durationMs: Math.round(performance.now() - started),
              };
              if (!subscribing) return next;
              const full = state.events.length >= EVENTS_KEPT;
              return {
                ...next,
                events: [
                  { at: Date.now(), result: response },
                  ...(full ? state.events.slice(0, EVENTS_KEPT - 1) : state.events),
                ],
                eventsDropped: state.eventsDropped + (full ? 1 : 0),
              };
            });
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
          name: sent.operationName,
          query: sent.query,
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
