import type { PreflightLog, PreflightPrompt } from '../../execution/preflight';
import type { HttpExchange } from '../../transport/types';

export type ExecutionStatus = 'idle' | 'fetching' | 'streaming' | 'error';

export type ExecutionErrorKind = 'not-sent' | 'no-response';

/** One result of a subscription, as it arrived. */
export type SubscriptionEvent = { at: number; result: string };

/** Where a subscription stands. `disconnected` is the endpoint ending it; `stopped` is the user. */
export type SubscriptionState = 'listening' | 'stopped' | 'disconnected';

/** The last run of the preflight script. `test` is a run on its own, with no operation after it. */
export type PreflightRun = {
  state: 'running' | 'passed' | 'failed' | 'stopped';
  test: boolean;
  durationMs?: number;
};

/** A finished run, kept so it can be opened again. Newest first in `recentRuns`. */
export type RecentRun = {
  at: number;
  /** The operation's name, when it has one. */
  name?: string;
  query: string;
  variables: string;
  /** The HTTP status, when the run went over HTTP. */
  status?: number;
  durationMs?: number;
  /** The endpoint did not answer. */
  failed: boolean;
};

export type ExecutionSlice = {
  endpoint: string;
  headers: Record<string, string>;
  status: ExecutionStatus;
  response: string;
  error?: string;
  /** Why a run ended in `error`: stopped before sending, or the request itself failed. */
  errorKind?: ExecutionErrorKind;
  /** From the start of the last run to its latest result. */
  durationMs?: number;
  /** The status and headers of the last run, when it went over HTTP. */
  exchange?: HttpExchange;
  /** Set while the last run was a subscription, and kept after it ends. */
  subscription?: SubscriptionState;
  /** What the subscription sent, newest first. Kept until the next run or `clearEvents`. */
  events: SubscriptionEvent[];
  clearEvents: () => void;
  /** When the subscription opened, for how long it has been listening. */
  subscriptionStartedAt?: number;
  /** The last runs that reached the endpoint, newest first. Kept with the open documents. */
  recentRuns: RecentRun[];
  /** Whether the query plan takes the whole workspace. */
  queryPlanFullScreen: boolean;
  setQueryPlanFullScreen: (fullScreen: boolean) => void;
  /** Env variables as typed, one `name=value` per line. Used as `{{name}}` in the endpoint, headers and variables. */
  environment: string;
  setEnvironment: (environment: string) => void;
  /** Whether the Env variables editor is open as a tab beside the documents. */
  environmentOpen: boolean;
  setEnvironmentOpen: (open: boolean) => void;
  /** Answer from the schema with made-up data and send nothing to the endpoint. */
  mock: boolean;
  setMock: (mock: boolean) => void;
  /** The script run before every operation. Shared by the host; Apiary only holds it. */
  preflightScript: string;
  setPreflightScript: (script: string) => void;
  /** Whether the script runs before an operation. A person's own choice. */
  preflightEnabled: boolean;
  setPreflightEnabled: (enabled: boolean) => void;
  /** Whether the script is open as a tab beside the documents. */
  preflightOpen: boolean;
  setPreflightOpen: (open: boolean) => void;
  preflight?: PreflightRun;
  /** What the last run of the script logged, oldest first. */
  preflightLogs: PreflightLog[];
  /** A `lab.prompt` waiting for an answer. The run waits with it. */
  preflightPrompt?: PreflightPrompt;
  /** Answers the waiting prompt. `null` stops the run. */
  answerPreflightPrompt: (value: string | null) => void;
  /** Runs the script once, without sending an operation. */
  testPreflight: () => Promise<void>;
  setEndpoint: (endpoint: string) => void;
  setHeaders: (headers: Record<string, string>) => void;
  execute: () => Promise<void>;
  cancel: () => void;
};
