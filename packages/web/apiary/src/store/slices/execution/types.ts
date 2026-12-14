import type { HttpExchange } from '../../transport/types';

export type ExecutionStatus = 'idle' | 'fetching' | 'streaming' | 'error';

export type ExecutionErrorKind = 'not-sent' | 'no-response';

/** One result of a subscription, as it arrived. */
export type SubscriptionEvent = { at: number; result: string };

/** Where a subscription stands. `disconnected` is the endpoint ending it; `stopped` is the user. */
export type SubscriptionState = 'listening' | 'stopped' | 'disconnected';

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
  /** What the subscription sent, newest first. Kept until the next run. */
  events: SubscriptionEvent[];
  /** Env variables as typed, one `name=value` per line. Used as `{{name}}` in the endpoint, headers and variables. */
  environment: string;
  setEnvironment: (environment: string) => void;
  /** Whether the Env variables editor is open as a tab beside the documents. */
  environmentOpen: boolean;
  setEnvironmentOpen: (open: boolean) => void;
  /** Answer from the schema with made-up data and send nothing to the endpoint. */
  mock: boolean;
  setMock: (mock: boolean) => void;
  setEndpoint: (endpoint: string) => void;
  setHeaders: (headers: Record<string, string>) => void;
  execute: () => Promise<void>;
  cancel: () => void;
};
