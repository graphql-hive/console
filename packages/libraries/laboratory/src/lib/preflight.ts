import { useCallback, useRef, useState } from 'react';
import cryptoJsSource from 'crypto-js/crypto-js.js?raw';
import type { LaboratoryEnv, LaboratoryEnvActions, LaboratoryEnvState } from './env';
import { LaboratoryPlugin } from './plugins';
import { PREFLIGHT_ALLOWED_GLOBALS } from './preflight-allowed-globals';
import { createPreflightSandbox } from './preflight-sandbox';

export interface LaboratoryPreflightLog {
  level: 'log' | 'warn' | 'error' | 'info' | 'system';
  message: unknown[];
  createdAt: string;
  /** Where in the script this came from, when the browser reports a usable stack. */
  line?: number;
  column?: number;
}

/**
 * Maps a stack frame back onto the user's script. The script runs inside a generated
 * `AsyncFunction`, so it starts three lines in (`async function anonymous(…`, `) {`,
 * `with(lab){`). A `console.x` frame points at the member name rather than the statement,
 * which is what `columnOffset` is for.
 */
export const readLineAndColumn = (stack?: string, columnOffset = 0) => {
  const match = stack?.match(/<anonymous>:(\d+):(\d+)/);

  if (!match) {
    return {};
  }

  return { line: Number(match[1]) - 3, column: Number(match[2]) - columnOffset };
};

export interface LaboratoryPreflightResult {
  status: 'success' | 'error';
  error?: string;
  logs: LaboratoryPreflightLog[];
  env: LaboratoryEnv;
  headers: Record<string, string>;
  pluginsState: Record<string, any>;
}

export interface LaboratoryPreflight {
  enabled: boolean;
  script: string;
  /**
   * The exact script the user last agreed to run. Only used with `requirePreflightApproval`. The
   * text rather than a digest: `crypto.subtle` is missing on plain-HTTP self-hosted instances.
   */
  approvedScript?: string | null;
  lastTestResult?: LaboratoryPreflightResult | null;
}

/** A script waiting for the user to approve or reject it. */
export interface LaboratoryPreflightApprovalRequest {
  script: string;
  /** The user approved an earlier version of this script. */
  isChanged: boolean;
}

export interface LaboratoryPreflightState {
  preflight: LaboratoryPreflight | null;
  /** Logs from every run, oldest first, not just the ones started from the Test button. */
  preflightLogs: LaboratoryPreflightLog[];
  isPreflightRunning: boolean;
  preflightApprovalRequest: LaboratoryPreflightApprovalRequest | null;
}

/** The script-supplied parts of a `lab.prompt()` call. */
export interface LaboratoryPreflightPromptField {
  title?: string;
  defaultValue?: string;
  description?: string;
  placeholder?: string;
}

/** A single `lab.prompt()` call waiting on the user. */
export interface LaboratoryPreflightPromptRequest extends LaboratoryPreflightPromptField {
  onSubmit?: (value: string | null) => void;
}

export type LaboratoryPreflightPrompt = (
  title: string,
  defaultValue: string,
  options?: { placeholder?: string; description?: string },
) => Promise<string | null>;

/**
 * How long a script may run before the worker is killed.
 * The clock only covers execution: it is paused while a
 * prompt is waiting on the user.
 */
export const PREFLIGHT_TIMEOUT = 30_000;

/**
 * Environment values are interpolated into headers as text and persisted by the host, so a
 * script can only store JSON scalars. Defined here and injected into the worker by source, so
 * the rule is stated once.
 */
export const isValidEnvValue = (value: unknown) =>
  value === null || ['string', 'number', 'boolean'].includes(typeof value);

/**
 * A function or `Headers` cannot cross postMessage; the clone error would fail the run.
 * Injected by source like `isValidEnvValue`, so no outer references.
 */
export const toLogText = (value: unknown): string => {
  if (typeof value === 'string') {
    return value;
  }

  try {
    return String(value);
  } catch {
    return Object.prototype.toString.call(value);
  }
};

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

/*
 * A script can reach the worker's real `postMessage` and send anything it likes, so the checks
 * inside the worker are a convenience for authors. These, on the page, are the ones that count.
 */

export const parsePreflightEnv = (value: unknown): LaboratoryEnv => {
  const variables = isRecord(value) && isRecord(value.variables) ? value.variables : {};

  return {
    variables: Object.fromEntries(
      Object.entries(variables).filter(
        ([key, variable]) => key !== '__proto__' && isValidEnvValue(variable),
      ),
    ) as LaboratoryEnv['variables'],
  };
};

export const parsePreflightHeaders = (value: unknown): Record<string, string> =>
  Object.fromEntries(
    Object.entries(isRecord(value) ? value : {}).filter(
      (entry): entry is [string, string] =>
        /^[!#$%&'*+.^_`|~0-9A-Za-z-]+$/.test(entry[0]) &&
        entry[0] !== '__proto__' &&
        typeof entry[1] === 'string' &&
        // What `fetch` accepts: Latin-1 without NUL, CR or LF.
        !entry[1].includes('\0') &&
        /^[^\r\n\u0100-\uFFFF]*$/.test(entry[1]),
    ),
  );

/** Takes over state only for plugins that expose a preflight API; the rest is not the script's. */
export const parsePreflightPluginsState = (
  value: unknown,
  previous: Record<string, any>,
  plugins: LaboratoryPlugin[],
): Record<string, any> => {
  const next = { ...previous };

  for (const { id, preflight } of plugins) {
    if (!preflight?.lab || !isRecord(value) || !isRecord(value[id])) {
      continue;
    }

    try {
      next[id] = JSON.parse(JSON.stringify(value[id]));
    } catch {
      // Not JSON (a cycle or a bigint), so it could not be persisted: keep the previous state.
    }
  }

  return next;
};

const toOptionalText = (value: unknown) =>
  value === undefined || value === null ? undefined : toLogText(value);

const toOptionalNumber = (value: unknown) => (typeof value === 'number' ? value : undefined);

// Shadowed as parameters of the script function, so only valid identifiers. Injected by source.
export const blockedGlobalNames = (names: Iterable<string>, allowed: ReadonlySet<string>) => {
  const blocked = new Set<string>();

  for (const name of names) {
    if (/^[A-Za-z_$][\w$]*$/.test(name) && !allowed.has(name)) {
      blocked.add(name);
    }
  }

  // Not a worker global; undefined instead of a ReferenceError.
  blocked.add('window');

  return Array.from(blocked);
};

export interface LaboratoryPreflightRunOptions {
  /** Aborting terminates the worker and settles the run as an error. */
  signal?: AbortSignal;
  /** Called as each log arrives, so a long-running script reports before it finishes. */
  onLog?: (log: LaboratoryPreflightLog) => void;
}

export interface LaboratoryPreflightActions {
  setPreflight: (preflight: LaboratoryPreflight) => void;
  /** Turns preflight on or off. Turning it on asks for approval first when that is required. */
  setPreflightEnabled: (enabled: boolean) => Promise<void>;
  answerPreflightApproval: (approved: boolean) => void;
  runPreflight: (
    plugins?: LaboratoryPlugin[],
    pluginsState?: Record<string, any>,
  ) => Promise<LaboratoryPreflightResult | null>;
  /** Runs the script on demand, ignoring `preflight.enabled`, and records the result. */
  testPreflight: (
    plugins?: LaboratoryPlugin[],
    pluginsState?: Record<string, any>,
  ) => Promise<LaboratoryPreflightResult | null>;
  /** Stops every in-flight run and releases any prompt waiting on the user. */
  abortPreflight: () => void;
  clearPreflightLogs: () => void;
  setLastTestResult: (result: LaboratoryPreflightResult | null) => void;
}

/**
 * Owns the one prompt dialog every preflight run shares. Runs overlap in practice (an
 * operation run while schema polling has a prompt open), and only one request can be on
 * screen, so a displaced request is answered with null rather than left waiting.
 */
export const usePreflightPrompt = () => {
  const [isPreflightPromptModalOpen, setIsPreflightPromptModalOpen] = useState(false);

  const [preflightPromptModalProps, setPreflightPromptModalProps] =
    useState<LaboratoryPreflightPromptRequest>({});

  const pendingPromptRef = useRef<LaboratoryPreflightPromptRequest['onSubmit']>(undefined);

  const answerPendingPrompt = useCallback((value: string | null) => {
    const pending = pendingPromptRef.current;
    pendingPromptRef.current = undefined;
    pending?.(value);
  }, []);

  const openPreflightPromptModal = useCallback(
    (request: LaboratoryPreflightPromptRequest) => {
      answerPendingPrompt(null);
      pendingPromptRef.current = request.onSubmit;

      setPreflightPromptModalProps({
        title: request.title,
        description: request.description,
        placeholder: request.placeholder,
        defaultValue: request.defaultValue,
        onSubmit: answerPendingPrompt,
      });

      setTimeout(() => {
        setIsPreflightPromptModalOpen(true);
      }, 200);
    },
    [answerPendingPrompt],
  );

  // Aborting a run leaves its dialog on screen with a script that no longer exists to answer,
  // so stopping closes it and releases the request with null.
  const closePreflightPromptModal = useCallback(() => {
    answerPendingPrompt(null);
    setIsPreflightPromptModalOpen(false);
  }, [answerPendingPrompt]);

  return {
    isPreflightPromptModalOpen,
    setIsPreflightPromptModalOpen,
    preflightPromptModalProps,
    openPreflightPromptModal,
    closePreflightPromptModal,
  };
};

export const usePreflight = (props: {
  defaultPreflight?: LaboratoryPreflight | null;
  onPreflightChange?: (preflight: LaboratoryPreflight | null) => void;
  envApi: LaboratoryEnvState & LaboratoryEnvActions;
  openPreflightPromptModal?: (request: LaboratoryPreflightPromptRequest) => void;
  /** Releases a prompt still waiting on the user, so aborting doesn't strand the dialog. */
  closePreflightPromptModal?: () => void;
  requirePreflightApproval?: boolean;
}): LaboratoryPreflightState & LaboratoryPreflightActions => {
  const [preflight, _setPreflight] = useState<LaboratoryPreflight | null>(
    props.defaultPreflight ?? null,
  );

  // An approval arrives while a run is awaiting it, so callbacks read the latest value from here
  // instead of the one they closed over.
  const preflightRef = useRef(preflight);
  const onPreflightChangeRef = useRef(props.onPreflightChange);
  onPreflightChangeRef.current = props.onPreflightChange;

  const commitPreflight = useCallback((next: LaboratoryPreflight) => {
    preflightRef.current = next;
    _setPreflight(next);
    onPreflightChangeRef.current?.(next);
  }, []);

  const [preflightApprovalRequest, setPreflightApprovalRequest] =
    useState<LaboratoryPreflightApprovalRequest | null>(null);
  const pendingApprovalRef = useRef<{
    script: string;
    promise: Promise<boolean>;
    resolve: (approved: boolean) => void;
  } | null>(null);

  // Seeded from the stored result so a reload still shows the last run, then owned entirely
  // by the runs themselves. Reading from both this and `lastTestResult` would make Clear look
  // broken: emptying one just falls back to the other.
  const [preflightLogs, setPreflightLogs] = useState<LaboratoryPreflightLog[]>(
    () => props.defaultPreflight?.lastTestResult?.logs ?? [],
  );
  const [runCount, setRunCount] = useState(0);

  // Runs overlap (an operation run, a schema poll, a Test run), so stopping has to reach all
  // of them rather than only the most recent.
  const runsRef = useRef(new Set<AbortController>());

  const { requirePreflightApproval = false } = props;

  const isApproved = useCallback(
    (preflight: LaboratoryPreflight | null) =>
      !requirePreflightApproval ||
      !preflight?.script.trim() ||
      preflight.approvedScript === preflight.script,
    [requirePreflightApproval],
  );

  const setPreflight = useCallback(
    (next: LaboratoryPreflight) => {
      const previous = preflightRef.current;

      // Editing a script you already approved keeps it approved. Editing one you have not
      // reviewed does not: the rest of it is still someone else's.
      commitPreflight(
        requirePreflightApproval && next.script !== previous?.script && isApproved(previous)
          ? { ...next, approvedScript: next.script }
          : next,
      );
    },
    [commitPreflight, isApproved, requirePreflightApproval],
  );

  const settleApproval = useCallback((approved: boolean) => {
    const pending = pendingApprovalRef.current;
    pendingApprovalRef.current = null;
    setPreflightApprovalRequest(null);
    pending?.resolve(approved);
  }, []);

  // Overlapping runs of the same script share one dialog and one answer.
  const requestApproval = useCallback(
    (script: string) => {
      if (pendingApprovalRef.current?.script === script) {
        return pendingApprovalRef.current.promise;
      }

      settleApproval(false);

      let resolve: (approved: boolean) => void = () => {};
      const promise = new Promise<boolean>(r => (resolve = r));
      pendingApprovalRef.current = { script, promise, resolve };
      setPreflightApprovalRequest({
        script,
        isChanged: !!preflightRef.current?.approvedScript,
      });

      return promise;
    },
    [settleApproval],
  );

  const answerPreflightApproval = useCallback(
    (approved: boolean) => {
      const pending = pendingApprovalRef.current;
      const current = preflightRef.current;

      if (pending && current) {
        if (approved) {
          commitPreflight({ ...current, approvedScript: pending.script });
        } else if (current.enabled) {
          // Otherwise schema polling would ask again on every tick.
          commitPreflight({ ...current, enabled: false });
        }
      }

      settleApproval(approved);
    },
    [commitPreflight, settleApproval],
  );

  const setPreflightEnabled = useCallback(
    async (enabled: boolean) => {
      const current = preflightRef.current ?? { script: '', enabled: false };

      if (enabled && !isApproved(current) && !(await requestApproval(current.script))) {
        return;
      }

      commitPreflight({ ...(preflightRef.current ?? current), enabled });
    },
    [commitPreflight, isApproved, requestApproval],
  );

  const { openPreflightPromptModal, closePreflightPromptModal } = props;

  const runScript = useCallback(
    async (script: string, plugins?: LaboratoryPlugin[], pluginsState?: Record<string, any>) => {
      const run = new AbortController();
      runsRef.current.add(run);
      setRunCount(runsRef.current.size);

      try {
        return await runIsolatedLabScript(
          script,
          props.envApi?.env ?? { variables: {} },
          openPreflightPromptModal
            ? (title, defaultValue, options) =>
                new Promise<string | null>(resolve =>
                  openPreflightPromptModal({
                    title,
                    defaultValue,
                    placeholder: options?.placeholder,
                    description: options?.description,
                    onSubmit: resolve,
                  }),
                )
            : undefined,
          plugins,
          pluginsState,
          {
            signal: run.signal,
            onLog: log => setPreflightLogs(previous => [...previous, log]),
          },
        );
      } finally {
        runsRef.current.delete(run);
        setRunCount(runsRef.current.size);
      }
    },
    [props.envApi.env, openPreflightPromptModal],
  );

  const runApproved = useCallback(
    async (plugins?: LaboratoryPlugin[], pluginsState?: Record<string, any>) => {
      const current = preflightRef.current;
      const script = current?.script ?? '';

      if (!isApproved(current) && !(await requestApproval(script))) {
        const log: LaboratoryPreflightLog = {
          level: 'system',
          message: ['The preflight script was not approved, so it did not run.'],
          createdAt: new Date().toISOString(),
        };
        setPreflightLogs(previous => [...previous, log]);

        return {
          status: 'error',
          error: 'Preflight script not approved',
          logs: [log],
          env: props.envApi?.env ?? { variables: {} },
          headers: {},
          pluginsState: pluginsState ?? {},
        } satisfies LaboratoryPreflightResult;
      }

      return runScript(script, plugins, pluginsState);
    },
    [isApproved, requestApproval, runScript, props.envApi.env],
  );

  const runPreflight = useCallback(
    async (plugins?: LaboratoryPlugin[], pluginsState?: Record<string, any>) =>
      preflightRef.current?.enabled ? runApproved(plugins, pluginsState) : null,
    [runApproved],
  );

  // The Test button runs the script the user is editing, whether or not preflight is enabled.
  const testPreflight = runApproved;

  const abortPreflight = useCallback(() => {
    for (const run of runsRef.current) {
      run.abort();
    }

    runsRef.current.clear();
    setRunCount(0);
    settleApproval(false);
    closePreflightPromptModal?.();
  }, [closePreflightPromptModal, settleApproval]);

  const clearPreflightLogs = useCallback(() => {
    setPreflightLogs([]);
  }, []);

  const setLastTestResult = useCallback(
    (result: LaboratoryPreflightResult | null) => {
      commitPreflight({
        ...(preflightRef.current ?? { script: '', enabled: true }),
        lastTestResult: result,
      });
    },
    [commitPreflight],
  );

  return {
    preflight,
    preflightLogs,
    isPreflightRunning: runCount > 0,
    preflightApprovalRequest,
    setPreflight,
    setPreflightEnabled,
    answerPreflightApproval,
    runPreflight,
    testPreflight,
    abortPreflight,
    clearPreflightLogs,
    setLastTestResult,
  };
};

export async function runIsolatedLabScript(
  script: string,
  env: LaboratoryEnv,
  prompt?: LaboratoryPreflightPrompt,
  plugins: LaboratoryPlugin[] = [],
  pluginsState: Record<string, any> = {},
  options?: LaboratoryPreflightRunOptions,
): Promise<LaboratoryPreflightResult> {
  const pluginsObjects = plugins
    .filter(plugin => plugin.preflight?.lab?.object)
    .map(plugin => plugin.preflight?.lab?.object);

  return new Promise(resolve => {
    const source = [
      cryptoJsSource.replace('}(this, function () {', '}(self, function () {'),
      /* javascript */ `
        const env =  {
          variables: ${JSON.stringify(env?.variables)} || {},
        };

        let promptResolve = null;

        // Declared out here because the catch below needs it too, and a const inside the try
        // would be out of scope exactly when a script has just failed.
        const readLineAndColumn = ${readLineAndColumn.toString()};
        const toLogText = ${toLogText.toString()};
        const blockedGlobalNames = ${blockedGlobalNames.toString()};
        const allowedGlobals = new Set(${JSON.stringify(Array.from(PREFLIGHT_ALLOWED_GLOBALS))});

        self.onmessage = async (event) => {
          if (event.data.type === 'prompt:result') {
            promptResolve?.(event.data.value || null);
          }

          if (event.data.type === 'init') {
            try {
              // 'console.'.length: the reported column points at the member, not the statement.
              const postLog = (level) => (...args) => {
                self.postMessage({
                  type: 'log',
                  level,
                  message: args.map(toLogText),
                  ...readLineAndColumn(new Error().stack, 8),
                });
              };

              self.console = {
                log: postLog('log'),
                warn: postLog('warn'),
                error: postLog('error'),
                info: postLog('info'),
              };

              let state = ${JSON.stringify(pluginsState)};

              const setState = (id, newState) => {
                Object.assign(state[id] ?? {}, newState);
              };
              
              const isValidEnvValue = ${isValidEnvValue.toString()};

              const lab = Object.freeze({
                CryptoJS,
                environment: {
                  get: (key) => env.variables[key],
                  set: (key, value) => {
                    if (!isValidEnvValue(value)) {
                      console.warn(
                        'lab.environment stores strings, numbers, booleans and null. The value for "' + key + '" was dropped.'
                      );
                      // Dropping the key too, so an older value can't survive under a name the
                      // script believes it just overwrote.
                      delete env.variables[key];
                      return;
                    }

                    env.variables[key] = value;
                  },
                  delete: (key) => {
                    delete env.variables[key];
                  }
                },
                request: {
                  headers: new Headers()
                },
                prompt: (title, defaultValue, options) => {
                  return new Promise((resolve) => {
                    promptResolve = resolve;
                    self.postMessage({ type: 'prompt', title, defaultValue, options: options ?? {} });
                  });
                },
                plugins: {
                  ${pluginsObjects
                    .map(obj => obj?.toString())
                    .map(obj => (obj?.startsWith('object') ? `function${obj.slice(6)}` : obj))
                    .map(
                      (obj, i) => `
                   ...(${obj})(${JSON.stringify(plugins[i].preflight?.lab?.props ?? {})}, state['${plugins[i].id}'] ?? {}, (newState) => setState('${plugins[i].id}', newState))  
                  `,
                    )
                    .join(',')}
                }
              });
  
              // for...in adds the enumerable worker members on the prototype chain.
              const globalNames = Object.getOwnPropertyNames(globalThis);
              for (const name in globalThis) {
                globalNames.push(name);
              }
              const blockedGlobals = blockedGlobalNames(globalNames, allowedGlobals);

              // call('undefined'): sloppy mode would otherwise make this the worker scope.
              // The script sits on its own line so reported lines map back by a fixed offset.
              const AsyncFunction = async function () {}.constructor;
              await new AsyncFunction('lab', 'CryptoJS', ...blockedGlobals, 'with(lab){\\n' + event.data.script + '\\n}').call('undefined', lab, CryptoJS);

              self.postMessage({ type: 'result', env: env, headers: Object.fromEntries(lab.request.headers.entries()), pluginsState: state });
            } catch (err) {
              const message = err && err.message ? err.message : toLogText(err);

              self.postMessage({
                type: 'log',
                level: 'error',
                message: [message],
                ...readLineAndColumn(err && err.stack),
              });
              self.postMessage({ type: 'result', error: message });
            }
          }
        };
      `,
    ].join('\n');

    const logs: LaboratoryPreflightLog[] = [];
    const worker = createPreflightSandbox(source);

    let isSettled = false;

    const pushLog = (log: LaboratoryPreflightLog) => {
      logs.push(log);
      options?.onLog?.(log);
    };

    let timeout: ReturnType<typeof setTimeout> | undefined;

    const stopTimeout = () => {
      clearTimeout(timeout);
      timeout = undefined;
    };

    const startTimeout = () => {
      stopTimeout();

      timeout = setTimeout(() => {
        pushLog({
          level: 'system',
          message: [`Run timed out after ${PREFLIGHT_TIMEOUT / 1000} seconds.`],
          createdAt: new Date().toISOString(),
        });

        settle({
          status: 'error',
          error: `Preflight execution timed out after ${PREFLIGHT_TIMEOUT / 1000} seconds`,
          logs,
          env,
          headers: {},
          pluginsState,
        });
      }, PREFLIGHT_TIMEOUT);
    };

    const abort = () => {
      // Output otherwise just stops mid-script with nothing saying why.
      pushLog({
        level: 'system',
        message: ['Run stopped.'],
        createdAt: new Date().toISOString(),
      });

      settle({
        status: 'error',
        error: 'Preflight aborted',
        logs,
        env,
        headers: {},
        pluginsState,
      });
    };

    // Single exit for the run: without it a failed run leaves its worker and frame alive for the
    // rest of the session.
    const settle = (result: LaboratoryPreflightResult) => {
      if (isSettled) {
        return;
      }

      isSettled = true;
      stopTimeout();
      options?.signal?.removeEventListener('abort', abort);
      worker.terminate();
      resolve(result);
    };

    worker.onmessage = ({ data }) => {
      if (isSettled || !isRecord(data)) {
        return;
      }

      if (data.type === 'result') {
        if (data.error) {
          settle({
            status: 'error',
            error: toLogText(data.error),
            logs,
            env,
            // The worker sends neither of these when the script throws.
            headers: {},
            pluginsState,
          });
        } else {
          const headers = parsePreflightHeaders(data.headers);

          if (Object.keys(headers).length > 0) {
            pushLog({
              level: 'system',
              message: [`Headers:\n${JSON.stringify(headers, null, 2)}`],
              createdAt: new Date().toISOString(),
            });
          }

          settle({
            status: 'success',
            logs,
            env: parsePreflightEnv(data.env),
            headers,
            pluginsState: parsePreflightPluginsState(data.pluginsState, pluginsState, plugins),
          });
        }
      } else if (data.type === 'log') {
        const level = (['log', 'warn', 'error', 'info'] as const).find(l => l === data.level);

        if (level) {
          pushLog({
            level,
            message: Array.isArray(data.message) ? data.message.map(toLogText) : [],
            createdAt: new Date().toISOString(),
            line: toOptionalNumber(data.line),
            column: toOptionalNumber(data.column),
          });
        }
      } else if (data.type === 'prompt') {
        // The script is parked until the user answers, and how long they take is not the
        // script's execution time, so the clock stops until the answer goes back.
        stopTimeout();

        const promptOptions = isRecord(data.options) ? data.options : {};

        // Without an answer the script awaits `lab.prompt()` forever and the worker never
        // reports a result, so a missing handler has to answer with null.
        const answer =
          prompt?.(
            toOptionalText(data.title) ?? '',
            // Optional for script authors, so it can be missing despite the signature.
            toOptionalText(data.defaultValue) as string,
            {
              placeholder: toOptionalText(promptOptions.placeholder),
              description: toOptionalText(promptOptions.description),
            },
          ) ?? Promise.resolve(null);

        void answer
          .catch(() => null)
          .then(value => {
            // A run that was aborted or timed out while the dialog was open has already
            // terminated its worker; the late answer is simply dropped.
            if (!isSettled) {
              startTimeout();
              worker.postMessage({ type: 'prompt:result', value });
            }
          });
      }
    };

    worker.onerror = error => {
      settle({
        status: 'error',
        error: error.message,
        logs,
        env,
        headers: {},
        pluginsState,
      });
    };

    if (options?.signal?.aborted) {
      abort();
      return;
    }

    options?.signal?.addEventListener('abort', abort);

    startTimeout();
    worker.postMessage({ type: 'init', script });
  });
}
