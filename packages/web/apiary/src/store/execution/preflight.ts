import { PREFLIGHT_ALLOWED_GLOBALS } from './preflight-allowed-globals';

export type PreflightLogLevel = 'log' | 'info' | 'warn' | 'error' | 'system';

export type PreflightLog = {
  at: number;
  level: PreflightLogLevel;
  message: string;
  /** The line of the script it came from, when the browser reports one. */
  line?: number;
};

/** What a script asks the person for with `lab.prompt`. */
export type PreflightPrompt = {
  title: string;
  defaultValue?: string;
  placeholder?: string;
  description?: string;
};

export type PreflightOutcome = {
  ok: boolean;
  error?: string;
  /** Every env variable after the run: the ones passed in, as the script left them. */
  environment: Record<string, string>;
  /** Headers the script set with `lab.request.headers`. */
  headers: Record<string, string>;
};

export type PreflightRunOptions = {
  environment: Record<string, string>;
  /** Aborting ends the script and settles the run as not ok. */
  signal: AbortSignal;
  onLog: (log: Omit<PreflightLog, 'at'>) => void;
  /** Answers `lab.prompt`. The clock stops while it waits. */
  prompt: (request: PreflightPrompt) => Promise<string | null>;
};

export type PreflightRunner = (
  script: string,
  options: PreflightRunOptions,
) => Promise<PreflightOutcome>;

/** How long a script may run, not counting the time a prompt waits for an answer. */
export const PREFLIGHT_TIMEOUT_MS = 30_000;

// The script runs inside a generated async function, so it starts three lines in. Injected into
// the worker by source.
const readLine = (stack?: string) => {
  const match = stack?.match(/<anonymous>:(\d+):\d+/);
  return match ? Number(match[1]) - 3 : undefined;
};

// A function or a Headers object cannot cross postMessage. Injected by source.
const toLogText = (value: unknown): string => {
  if (typeof value === 'string') return value;
  try {
    if (typeof value === 'object' && value !== null && !(value instanceof Error)) {
      return JSON.stringify(value);
    }
    return String(value);
  } catch {
    return Object.prototype.toString.call(value);
  }
};

// Shadowed as parameters of the script function, so only valid identifiers. Injected by source.
const blockedGlobalNames = (names: Iterable<string>, allowed: ReadonlySet<string>) => {
  const blocked = new Set<string>();
  for (const name of names) {
    if (/^[A-Za-z_$][\w$]*$/.test(name) && !allowed.has(name)) blocked.add(name);
  }
  // Not a worker global; undefined instead of a ReferenceError.
  blocked.add('window');
  return Array.from(blocked);
};

const workerSource = (environment: Record<string, string>) => /* javascript */ `
const variables = ${JSON.stringify(environment)};
let promptResolve = null;
const readLine = ${readLine.toString()};
const toLogText = ${toLogText.toString()};
const blockedGlobalNames = ${blockedGlobalNames.toString()};
const allowedGlobals = new Set(${JSON.stringify(Array.from(PREFLIGHT_ALLOWED_GLOBALS))});

self.onmessage = async event => {
  if (event.data.type === 'prompt:result') {
    promptResolve?.(event.data.value ?? null);
    return;
  }
  if (event.data.type !== 'init') return;

  try {
    const postLog = level => (...args) => {
      self.postMessage({
        type: 'log',
        level,
        message: args.map(toLogText).join(' '),
        line: readLine(new Error().stack),
      });
    };
    self.console = {
      log: postLog('log'),
      info: postLog('info'),
      warn: postLog('warn'),
      error: postLog('error'),
    };

    const lab = Object.freeze({
      environment: {
        get: key => variables[key],
        set: (key, value) => {
          if (value === null || !['string', 'number', 'boolean'].includes(typeof value)) {
            console.warn(
              'lab.environment stores strings, numbers and booleans. The value for "' + key + '" was dropped.',
            );
            delete variables[key];
            return;
          }
          if (/[\\r\\n]/.test(String(value))) {
            console.warn(
              'An env variable is one line. The value for "' + key + '" has a line break and was dropped.',
            );
            delete variables[key];
            return;
          }
          variables[key] = String(value);
        },
        delete: key => {
          delete variables[key];
        },
      },
      request: { headers: new Headers() },
      prompt: (title, defaultValue, options) =>
        new Promise(resolve => {
          promptResolve = resolve;
          self.postMessage({
            type: 'prompt',
            title: String(title ?? ''),
            defaultValue: defaultValue == null ? undefined : String(defaultValue),
            placeholder: options?.placeholder,
            description: options?.description,
          });
        }),
    });

    // for...in adds the enumerable worker members on the prototype chain.
    const globalNames = Object.getOwnPropertyNames(globalThis);
    for (const name in globalThis) globalNames.push(name);
    const blocked = blockedGlobalNames(globalNames, allowedGlobals);

    // A string receiver: undefined would make \`this\` the worker scope in sloppy mode. A nested
    // function's \`this\` still is, so this is no sandbox. The script sits on its own line so
    // reported lines map back by a fixed offset.
    const AsyncFunction = async function () {}.constructor;
    await new AsyncFunction('lab', ...blocked, 'with(lab){\\n' + event.data.script + '\\n}').call(
      'undefined',
      lab,
    );

    self.postMessage({
      type: 'result',
      environment: variables,
      headers: Object.fromEntries(lab.request.headers.entries()),
    });
  } catch (error) {
    const message =
      error && error.message ? (error.name || 'Error') + ': ' + error.message : toLogText(error);
    self.postMessage({ type: 'log', level: 'error', message, line: readLine(error && error.stack) });
    self.postMessage({ type: 'result', error: message });
  }
};
`;

/**
 * Runs a preflight script in a Worker of its own, off the page's DOM and main thread. Inside, `lab`
 * gives it the env variables, the headers of the next request and a prompt, and globals outside a
 * short list are hidden by name. It is not isolated: the worker shares the page's origin, so the
 * script can still reach the worker scope, and its `fetch` sends the viewer's cookies. A script runs
 * with the access of whoever runs it, so a shared one is trusted code.
 */
export const runPreflightInWorker: PreflightRunner = (script, options) =>
  new Promise(resolve => {
    const url = URL.createObjectURL(
      new Blob([workerSource(options.environment)], { type: 'application/javascript' }),
    );
    const worker = new Worker(url, { type: 'module' });
    let settled = false;
    let timeout: ReturnType<typeof setTimeout> | undefined;

    // The one way out, so a failed run never leaves its worker or its blob URL behind.
    const settle = (outcome: Partial<PreflightOutcome> & { ok: boolean }) => {
      if (settled) return;
      settled = true;
      clearTimeout(timeout);
      options.signal.removeEventListener('abort', abort);
      worker.terminate();
      URL.revokeObjectURL(url);
      resolve({ environment: options.environment, headers: {}, ...outcome });
    };

    const abort = () => {
      options.onLog({ level: 'system', message: 'Preflight stopped' });
      settle({ ok: false, error: 'Stopped' });
    };

    const startClock = () => {
      clearTimeout(timeout);
      timeout = setTimeout(() => {
        const error = `The script ran for more than ${PREFLIGHT_TIMEOUT_MS / 1000} seconds`;
        options.onLog({ level: 'error', message: error });
        settle({ ok: false, error });
      }, PREFLIGHT_TIMEOUT_MS);
    };

    worker.onmessage = ({ data }: MessageEvent<Record<string, unknown>>) => {
      if (data.type === 'log') {
        options.onLog({
          level: data.level as PreflightLogLevel,
          message: String(data.message),
          line: typeof data.line === 'number' && data.line > 0 ? data.line : undefined,
        });
      } else if (data.type === 'prompt') {
        clearTimeout(timeout);
        void options
          .prompt({
            title: String(data.title),
            defaultValue: data.defaultValue as string | undefined,
            placeholder: data.placeholder as string | undefined,
            description: data.description as string | undefined,
          })
          .catch(() => null)
          .then(value => {
            if (settled) return;
            startClock();
            worker.postMessage({ type: 'prompt:result', value });
          });
      } else if (data.type === 'result') {
        if (typeof data.error === 'string') settle({ ok: false, error: data.error });
        else {
          settle({
            ok: true,
            environment: data.environment as Record<string, string>,
            headers: data.headers as Record<string, string>,
          });
        }
      }
    };

    worker.onerror = event => {
      options.onLog({ level: 'error', message: event.message });
      settle({ ok: false, error: event.message });
    };

    if (options.signal.aborted) {
      abort();
      return;
    }
    options.signal.addEventListener('abort', abort);
    startClock();
    worker.postMessage({ type: 'init', script });
  });
