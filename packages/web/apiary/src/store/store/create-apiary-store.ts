import { createStore } from 'zustand/vanilla';
import { mergeLabels, type ApiaryLabelsOverride } from '../../labels/labels';
import { isMock } from '../execution/is-mock';
import { runPreflightInWorker, type PreflightRunner } from '../execution/preflight';
import { sentHeaders } from '../execution/sent-headers';
import { createDataSlice } from '../slices/data/data-slice';
import type { ApiaryData } from '../slices/data/types';
import { createDocumentSlice } from '../slices/document/document-slice';
import type { OpenDocument, SavedCopy } from '../slices/document/types';
import { createExecutionSlice } from '../slices/execution/execution-slice';
import type { HeaderPair, SavedHeaders } from '../slices/execution/types';
import { createSchemaSlice } from '../slices/schema/schema-slice';
import { createSettingsSlice } from '../slices/settings/settings-slice';
import { createTransport } from '../transport/transport';
import type { HttpExchange, Transport, TransportFactory } from '../transport/types';
import { notifyChanges, type ApiaryOnChange } from './notify-changes';
import type { ApiarySettings } from './saved-state';
import type { AppState } from './types';

/**
 * An operation open as a tab when Apiary starts. The `id`, `operationName` and `savedCopy` are what
 * `onChange.documents` hands over, so a stored document comes back as it was.
 */
export type SeededDocument = {
  id?: string;
  title?: string;
  query: string;
  variables?: string;
  headers?: HeaderPair[];
  extensions?: string;
  operationName?: string;
  savedCopy?: SavedCopy;
};

/** A run that has already finished when Apiary starts, shown in the response pane. */
export type SeededRun = { response: string; durationMs?: number; exchange?: HttpExchange };

/**
 * State a host can seed at creation.
 *
 * Excludes anything the app owns rather than the host. `status` and `error` are outputs.
 * `cursor` and `operationName` look like config but the editor overwrites both on mount, since
 * createEditorView fires its selection and active-operation callbacks while constructing the view.
 */
export type ApiaryInitialState = Partial<
  Pick<
    AppState,
    | 'endpoint'
    | 'subscriptionsEndpoint'
    | 'providedHeaders'
    | 'query'
    | 'variables'
    | 'schema'
    | 'preflightScript'
    | 'preflightEnabled'
    | 'preflightApprovedScript'
    | 'environment'
    | 'recentRuns'
    | 'view'
    | 'panelTab'
  >
> & {
  /** The tabs open at the start. Takes the place of `query` and `variables`. */
  documents?: readonly SeededDocument[];
  /** The tab on screen at the start, by `id`. The first one without it. */
  activeDocumentId?: string;
  /** The response of the document on screen. */
  run?: SeededRun;
  /** The person's own headers, and the provided ones they turned off. */
  headers?: Partial<SavedHeaders>;
  settings?: Partial<ApiarySettings>;
};

export type CreateApiaryStoreOptions = {
  /** Seeded inside the creator, so `getInitialState` holds it too. */
  initialState?: ApiaryInitialState;
  /** What the host knows about the API, for any brick to show. */
  data?: ApiaryData;
  /** The strings the host changes. Every other string keeps its English default. */
  labels?: ApiaryLabelsOverride;
  /**
   * Called as what is worth keeping changes. Apiary stores nothing itself. A function is read on
   * every change, for callbacks that are replaced over time.
   */
  onChange?: ApiaryOnChange | (() => ApiaryOnChange);
  /**
   * Replaces endpoint-based selection. The static form ignores endpoint,
   * headers and fetch; prefer the factory form, which receives them.
   */
  transport?: Transport | TransportFactory;
  /** Swapped into the default HTTP transport. */
  fetch?: typeof globalThis.fetch;
  /** Replaces the Worker a preflight script runs in, for tests. */
  preflightRunner?: PreflightRunner;
};

// JSX hands over `endpoint={undefined}` routinely, and spreading that would
// clobber the slice defaults. Entries are widened to unknown because the
// optional-property types claim a value can never be undefined, which is true
// of the type and not of the object.
const seededDocuments = (documents: readonly SeededDocument[], activeDocumentId?: string) => {
  const open: OpenDocument[] = documents.map((document, index) => ({
    id: document.id ?? `document-${index + 1}`,
    title: document.title,
    query: document.query,
    variables: document.variables ?? '',
    headers: document.headers ?? [],
    extensions: document.extensions ?? '',
    operationName: document.operationName,
    savedCopy: document.savedCopy,
    cursor: 0,
    response: '',
  }));
  const active = open.find(document => document.id === activeDocumentId) ?? open[0];
  return {
    documents: open,
    activeDocumentId: active?.id,
    query: active?.query ?? '',
    variables: active?.variables ?? '',
    operationName: active?.operationName,
    savedCopy: active?.savedCopy,
  };
};

const definedOnly = <T extends object>(seed: T): T =>
  Object.fromEntries(
    Object.entries(seed as Record<string, unknown>).filter(([, value]) => value !== undefined),
  ) as T;

/** The store every Apiary component reads. It keeps nothing between visits: see `onChange`. */
export const createApiaryStore = ({
  initialState,
  data,
  labels,
  onChange,
  transport,
  fetch,
  preflightRunner,
}: CreateApiaryStoreOptions = {}) => {
  const store = createStore<AppState>()((set, get, api) => {
    const { documents, activeDocumentId, run, headers, settings, ...seed } = definedOnly(
      initialState ?? {},
    );

    return {
      ...createDataSlice(set, get, api),
      ...createDocumentSlice(set, get, api),
      ...createExecutionSlice(set, get, api),
      ...createSchemaSlice(set, get, api),
      ...createSettingsSlice(set, get, api),

      getTransport: overrides => {
        const state = get();
        const options = {
          endpoint: state.endpoint,
          headers: sentHeaders(state),
          schema: state.schema,
          fetch,
          mock: isMock(state),
          credentials: state.credentials,
          timeoutMs: state.timeoutSeconds > 0 ? state.timeoutSeconds * 1000 : undefined,
          useGetForQueries: state.useGetForQueries,
          subscriptionProtocol: state.subscriptionProtocol,
          subscriptionsEndpoint: state.subscriptionsEndpoint,
          ...overrides,
        };

        // Transport is an object with an execute method, so a function is
        // unambiguously the factory form.
        if (typeof transport === 'function') return transport(options);
        return transport ?? createTransport(options);
      },

      runPreflightScript: preflightRunner ?? runPreflightInWorker,

      dispose: () => {
        get().cancel();
        get().abandonConnect();
      },

      ...seed,
      ...definedOnly(settings ?? {}),
      ...(headers?.custom ? { customHeaders: headers.custom } : {}),
      ...(headers?.providedOff ? { providedHeadersOff: headers.providedOff } : {}),
      ...(documents?.length ? seededDocuments(documents, activeDocumentId) : {}),
      ...(run
        ? { response: run.response, durationMs: run.durationMs, exchange: run.exchange }
        : {}),
      ...(data ? { data } : {}),
      ...(labels ? { labels: mergeLabels(labels) } : {}),
      // A seeded schema is loaded by definition, so the connection bar
      // should not read "not connected" beside a working editor.
      ...(seed.schema ? { schemaStatus: 'connected' as const } : {}),
    };
  });

  if (onChange) notifyChanges(store, typeof onChange === 'function' ? onChange : () => onChange);

  return store;
};
