import type { HttpExchange } from '../../transport/types';

export type ExecutionStatus = 'idle' | 'fetching' | 'streaming' | 'error';

export type ExecutionErrorKind = 'not-sent' | 'no-response';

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
  setEndpoint: (endpoint: string) => void;
  setHeaders: (headers: Record<string, string>) => void;
  execute: () => Promise<void>;
  cancel: () => void;
};
