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

/** One of the person's own headers. A pair that is off is kept and not sent. */
export type HeaderPair = { name: string; value: string; enabled: boolean };

/** What a host keeps of the headers: the person's own pairs, and the provided headers turned off. */
export type SavedHeaders = { custom: HeaderPair[]; providedOff: string[] };

/** A view of the response pane. */
export type ResponseView = 'table' | 'json' | 'headers' | 'events' | 'plan' | 'preflight';

export type ExecutionSlice = {
  endpoint: string;
  /** Where `graphql-sse` subscriptions go, when the host gives an address of its own. */
  subscriptionsEndpoint?: string;
  setSubscriptionsEndpoint: (endpoint: string | undefined) => void;
  /** Headers the host provides for every operation. Followed as the host's prop changes. */
  providedHeaders: Record<string, string>;
  setProvidedHeaders: (headers: Record<string, string>) => void;
  /** The names of provided headers the person turned off. */
  providedHeadersOff: string[];
  setProvidedHeaderEnabled: (name: string, enabled: boolean) => void;
  /** The person's own headers, for every document. One with the name of a provided header is sent in its place. */
  customHeaders: HeaderPair[];
  setCustomHeaders: (headers: HeaderPair[]) => void;
  status: ExecutionStatus;
  response: string;
  error?: string;
  /** Why a run ended in `error`: stopped before sending, or the request itself failed. */
  errorKind?: ExecutionErrorKind;
  /** From the start of the last run to its latest result. */
  durationMs?: number;
  /** The status and headers of the last run, when it went over HTTP. */
  exchange?: HttpExchange;
  /** Whether the last run was answered with made-up data, with nothing sent. */
  mocked?: boolean;
  /** Set while the last run was a subscription, and kept after it ends. */
  subscription?: SubscriptionState;
  /**
   * What the subscription sent, newest first. Kept until the next run or `clearEvents`. A long
   * stream keeps its newest `EVENTS_KEPT`; `eventsDropped` counts the ones let go.
   */
  events: SubscriptionEvent[];
  eventsDropped: number;
  clearEvents: () => void;
  /** When the subscription opened, for how long it has been listening. */
  subscriptionStartedAt?: number;
  /** The last runs that reached the endpoint, newest first. */
  recentRuns: RecentRun[];
  /**
   * The view of the response the person picked. The pane falls back from one that has nothing to
   * show, and shows a subscription's events until a view is picked while it runs.
   */
  responseView: ResponseView;
  /** Whether a view was picked since the subscription started. */
  responseViewPicked: boolean;
  setResponseView: (view: ResponseView) => void;
  /** Whether the query plan takes the whole workspace. */
  queryPlanFullScreen: boolean;
  setQueryPlanFullScreen: (fullScreen: boolean) => void;
  /** Env variables as typed, one `name=value` per line. Used as `{{name}}` in the endpoint, headers and variables. */
  environment: string;
  setEnvironment: (environment: string) => void;
  /** Whether the Env variables editor is open, in a sheet over the page. */
  environmentOpen: boolean;
  setEnvironmentOpen: (open: boolean) => void;
  /** Answer from the schema with made-up data and send nothing to the endpoint. */
  mock: boolean;
  setMock: (mock: boolean) => void;
  /** The script run before every operation. Shared by the host; Apiary only holds it. */
  preflightScript: string;
  setPreflightScript: (script: string) => void;
  /**
   * What is typed in the script's editor and not saved yet. Test runs it; operations run the saved
   * script. Nothing when the editor holds what is saved.
   */
  preflightDraft: string | undefined;
  setPreflightDraft: (script: string) => void;
  /** Makes the draft the script, which hands it to the host through `onChange.preflightScript`. */
  savePreflight: () => void;
  /** Drops the draft, so the editor holds the saved script again. */
  discardPreflight: () => void;
  /**
   * Whether the script runs before an operation. A person's own choice. Turning it on asks for the
   * script's approval first, where the host requires it.
   */
  preflightEnabled: boolean;
  setPreflightEnabled: (enabled: boolean) => void;
  /** Whether the script is open, in a sheet over the page. */
  preflightOpen: boolean;
  setPreflightOpen: (open: boolean) => void;
  preflight?: PreflightRun;
  /** What the last run of the script logged, oldest first. */
  preflightLogs: PreflightLog[];
  /**
   * The exact script the person last agreed to run, for a host whose `data.preflight.requireApproval`
   * is on. The text and not a digest: `crypto.subtle` is missing on a plain HTTP page.
   */
  preflightApprovedScript: string | undefined;
  /** A script waiting to be approved. `changed` when an earlier version was approved. */
  preflightApproval?: { script: string; changed: boolean };
  /** Answers the waiting review. Approving keeps the script as the approved one. */
  answerPreflightApproval: (approved: boolean) => void;
  /** A `lab.prompt` waiting for an answer. The run waits with it. */
  preflightPrompt?: PreflightPrompt;
  /** Answers the waiting prompt. `null` stops the run. */
  answerPreflightPrompt: (value: string | null) => void;
  /** Runs the script once, without sending an operation. */
  testPreflight: () => Promise<void>;
  setEndpoint: (endpoint: string) => void;
  execute: () => Promise<void>;
  cancel: () => void;
};
