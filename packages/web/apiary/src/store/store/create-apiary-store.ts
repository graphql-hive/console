import { persist } from 'zustand/middleware';
import { createStore } from 'zustand/vanilla';
import { mergeLabels, type ApiaryLabelsOverride } from '../../labels/labels';
import { runPreflightInWorker, type PreflightRunner } from '../execution/preflight';
import { createDataSlice } from '../slices/data/data-slice';
import type { ApiaryData } from '../slices/data/types';
import { createDocumentSlice } from '../slices/document/document-slice';
import type { OpenDocument } from '../slices/document/types';
import { createExecutionSlice } from '../slices/execution/execution-slice';
import { createSchemaSlice } from '../slices/schema/schema-slice';
import { createSettingsSlice } from '../slices/settings/settings-slice';
import { createTransport } from '../transport/transport';
import type { HttpExchange, Transport, TransportFactory } from '../transport/types';
import { readStoredDocuments, writeDocumentsOnChange } from './persist-documents';
import {
  createMemoryStorage,
  settingsPersistOptions,
  type PersistSettingsOptions,
} from './persist-settings';
import type { AppState } from './types';

/** An operation open as a tab when Apiary starts. */
export type SeededDocument = { title?: string; query: string; variables?: string };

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
    | 'headers'
    | 'query'
    | 'variables'
    | 'schema'
    | 'objectFieldInsertionMode'
    | 'showFieldTypes'
    | 'preflightScript'
    | 'preflightEnabled'
    | 'environment'
    | 'view'
  >
> & {
  /** The tabs open at the start, the first one on screen. Takes the place of `query` and `variables`. */
  documents?: readonly SeededDocument[];
  /** The response of the document on screen. */
  run?: SeededRun;
};

export type CreateApiaryStoreOptions = PersistSettingsOptions & {
  /**
   * Set false to leave the host's storage alone. State still works, it just has
   * nowhere to survive to.
   */
  persist?: boolean;
  /**
   * Seeded inside the creator rather than applied afterwards: persist wraps
   * setState, so a later write would hit storage and desync getInitialState.
   * Persisted settings still win, since hydration merges over this.
   */
  initialState?: ApiaryInitialState;
  /** What the host knows about the API, for any brick to show. */
  data?: ApiaryData;
  /** The strings the host changes. Every other string keeps its English default. */
  labels?: ApiaryLabelsOverride;
  /**
   * Give a key to keep the open documents between visits; without one they are not stored. Its own
   * key, so clearing preferences leaves the documents alone and a host can keep a set per target.
   * Stored documents win over a seeded query and variables.
   */
  documentsStorageKey?: string;
  /**
   * Replaces endpoint-based selection. The static form ignores endpoint,
   * headers and fetch; prefer the factory form, which receives them.
   */
  transport?: Transport | TransportFactory;
  /** Swapped into the default HTTP transport. */
  fetch?: typeof globalThis.fetch /** Replaces the Worker a preflight script runs in, for tests. */;
  preflightRunner?: PreflightRunner;
};

// JSX hands over `endpoint={undefined}` routinely, and spreading that would
// clobber the slice defaults. Entries are widened to unknown because the
// optional-property types claim a value can never be undefined, which is true
// of the type and not of the object.
const seededDocuments = (documents: readonly SeededDocument[]) => {
  const open: OpenDocument[] = documents.map((document, index) => ({
    id: `document-${index + 1}`,
    title: document.title,
    query: document.query,
    variables: document.variables ?? '',
    cursor: 0,
    response: '',
  }));
  return {
    documents: open,
    activeDocumentId: open[0]?.id,
    query: open[0]?.query ?? '',
    variables: open[0]?.variables ?? '',
  };
};

const definedOnly = (seed: ApiaryInitialState): ApiaryInitialState =>
  Object.fromEntries(
    Object.entries(seed as Record<string, unknown>).filter(([, value]) => value !== undefined),
  );

/**
 * The store, with user preferences persisted. Persistence is wired here rather
 * than in a slice so there is one place that decides what leaves memory.
 */
export const createApiaryStore = ({
  persist: shouldPersist = true,
  storage,
  storageKey,
  documentsStorageKey,
  initialState,
  data,
  labels,
  transport,
  fetch,
  preflightRunner,
}: CreateApiaryStoreOptions = {}) => {
  const documentStorage =
    shouldPersist && documentsStorageKey
      ? (storage ?? (typeof localStorage === 'undefined' ? undefined : localStorage))
      : undefined;

  const store = createStore<AppState>()(
    persist(
      (set, get, api) => {
        const { documents, run, ...seed } = definedOnly(initialState ?? {});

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
              headers: state.headers,
              schema: state.schema,
              fetch,
              mock: state.mock,
              credentials: state.credentials,
              timeoutMs: state.timeoutSeconds > 0 ? state.timeoutSeconds * 1000 : undefined,
              useGetForQueries: state.useGetForQueries,
              subscriptionProtocol: state.subscriptionProtocol,
              ...overrides,
            };

            // Transport is an object with an execute method, so a function is
            // unambiguously the factory form.
            if (typeof transport === 'function') return transport(options);
            return transport ?? createTransport(options);
          },

          runPreflightScript: preflightRunner ?? runPreflightInWorker,

          ...seed,
          ...(documents?.length ? seededDocuments(documents) : {}),
          ...(run
            ? { response: run.response, durationMs: run.durationMs, exchange: run.exchange }
            : {}),
          ...(data ? { data } : {}),
          ...(labels ? { labels: mergeLabels(labels) } : {}),
          // A seeded schema is loaded by definition, so the connection bar
          // should not read "not connected" beside a working editor.
          ...(seed.schema ? { schemaStatus: 'connected' as const } : {}),
          ...(documentStorage && documentsStorageKey
            ? readStoredDocuments(documentStorage, documentsStorageKey)
            : {}),
        };
      },
      settingsPersistOptions({
        // Opting out swaps the backing store rather than dropping the
        // middleware, so the store's type and behavior stay identical either
        // way and only the destination changes.
        storage: shouldPersist ? storage : createMemoryStorage(),
        storageKey,
      }),
    ),
  );

  if (documentStorage && documentsStorageKey) {
    writeDocumentsOnChange(store, documentStorage, documentsStorageKey);
  }

  return store;
};
