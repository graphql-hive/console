import { useEffect, useRef, useState, type ReactNode } from 'react';
import type { GraphQLSchema } from 'graphql';
import type { StateStorage } from 'zustand/middleware';
import type { StoreApi } from 'zustand/vanilla';
import { sameLabels, type ApiaryLabelsOverride } from '../labels/labels';
import {
  createApiaryStore,
  type ApiaryData,
  type AppState,
  type LabView,
  type ObjectFieldInsertionMode,
  type SeededDocument,
  type SeededRun,
  type Transport,
  type TransportFactory,
} from '../store';
import { ApiaryStoreContext } from './apiary-store-context';
import { NotifyContext, type Notify } from './notify-context';
import { OwnToasts } from './own-toasts';

/** Where operations go. Followed as the host's props change. */
export type ApiaryConnection = {
  endpoint?: string;
  headers?: Record<string, string>;
  /** A schema the host already has. Without one, `setup.autoConnect` introspects the endpoint. */
  schema?: GraphQLSchema;
};

/**
 * Where Apiary starts. Read once when the store is made; later changes are ignored so a person's
 * edits are never overwritten.
 */
export type ApiaryDefaults = {
  query?: string;
  variables?: string;
  /** The tabs open at the start, the first one on screen. Takes the place of `query` and `variables`. */
  documents?: readonly SeededDocument[];
  /** A run that has already finished, shown in the response pane. */
  run?: SeededRun;
  view?: LabView;
  /** The preflight script the host has stored. */
  preflightScript?: string;
  /** Whether the script runs before every operation. A stored choice of the person's wins. */
  preflightEnabled?: boolean;
  /** Env variables, one `name=value` per line. */
  environment?: string;
  objectFieldInsertionMode?: ObjectFieldInsertionMode;
  showFieldTypes?: boolean;
};

/** How the store is wired. Read once when the store is made. */
export type ApiarySetup = {
  /** Introspect the endpoint on mount and when it changes. Skipped when a schema is given. */
  autoConnect?: boolean;
  /** Replaces endpoint-based transport selection. */
  transport?: Transport | TransportFactory;
  fetch?: typeof globalThis.fetch;
  persist?: boolean;
  storage?: StateStorage;
  /** Override when two IDEs share an origin, or their settings collide. */
  storageKey?: string;
  /** Give a key to keep the open documents between visits. Without one they are not stored. */
  documentsStorageKey?: string;
};

type ProviderConfig = {
  connection?: ApiaryConnection;
  defaults?: ApiaryDefaults;
  /** What the host knows about the API, for any brick to show. Followed as it changes. */
  data?: ApiaryData;
  /**
   * The strings the host changes, by section: `{ responsePane: { headers: 'Kopfzeilen' } }`. Every
   * other string keeps its English default. Followed as it changes.
   */
  labels?: ApiaryLabelsOverride;
  setup?: ApiarySetup;
};

export type ApiaryProviderProps = {
  children: ReactNode;
  /**
   * Shows the result of an action, such as a copy. Pass the host's own toast so the page has one
   * stack of toasts. Without it Apiary shows its own.
   */
  notify?: Notify;
} & (
  | ({ store: StoreApi<AppState> } & { [K in keyof ProviderConfig]?: never })
  | ({ store?: never } & ProviderConfig)
);

const shallowEqual = (a: object | undefined, b: object | undefined) => {
  if (a === b) return true;
  if (!a || !b) return false;

  const left = a as Record<string, unknown>;
  const right = b as Record<string, unknown>;
  const keys = Object.keys(left);
  return keys.length === Object.keys(right).length && keys.every(key => left[key] === right[key]);
};

/**
 * Creates the store every Apiary component reads. `defaults` and `setup` are read once; `connection`
 * and `data` are followed as they change.
 */
export const ApiaryProvider = ({
  children,
  store: providedStore,
  notify,
  connection = {},
  defaults = {},
  data,
  labels,
  setup = {},
}: ApiaryProviderProps) => {
  const { endpoint, headers, schema } = connection;

  // Built unconditionally so the hook order never depends on a prop, then
  // discarded when the caller brought their own. Reading `store` off state
  // instead would freeze the first one passed.
  // eslint-disable-next-line react/hook-use-state
  const [ownStore] = useState(() =>
    createApiaryStore({
      persist: setup.persist,
      storage: setup.storage,
      storageKey: setup.storageKey,
      documentsStorageKey: setup.documentsStorageKey,
      transport: setup.transport,
      fetch: setup.fetch,
      initialState: { endpoint, headers, schema, ...defaults },
      data,
      labels,
    }),
  );

  const store = providedStore ?? ownStore;
  const synced = useRef({ endpoint, headers, schema, data, labels });

  useEffect(() => {
    // Compared against the previous prop, not against store state: comparing
    // against state would re-assert the prop over a user's own edits.
    const previous = synced.current;
    synced.current = { endpoint, headers, schema, data, labels };

    if (providedStore) return;

    if (endpoint !== undefined && endpoint !== previous.endpoint) {
      store.getState().setEndpoint(endpoint);
    }

    if (headers !== undefined && !shallowEqual(headers, previous.headers)) {
      store.getState().setHeaders(headers);
    }

    // Guarded on undefined because setSchema accepts it, so an omitted or
    // still-loading prop would otherwise wipe a schema the user connected to.
    if (schema !== undefined && schema !== previous.schema) {
      store.getState().setSchema(schema);
      store.setState({ schemaStatus: 'connected' });
    }

    // Hosts often pass a fresh object each render, so only a changed entry counts as a change.
    if (data !== undefined && !shallowEqual(data, previous.data)) {
      store.getState().setData(data);
    }

    if (!sameLabels(labels, previous.labels)) {
      store.getState().setLabels(labels);
    }
  }, [store, providedStore, endpoint, headers, schema, data, labels]);

  // Declared after the sync above, so the store already holds a new endpoint.
  // The props type rules out autoConnect alongside a provided store.
  const { autoConnect } = setup;
  useEffect(() => {
    if (!autoConnect || schema) return;
    void store.getState().connect();
  }, [autoConnect, schema, store, endpoint]);

  const content = (
    <ApiaryStoreContext.Provider value={store}>{children}</ApiaryStoreContext.Provider>
  );
  return notify ? (
    <NotifyContext.Provider value={notify}>{content}</NotifyContext.Provider>
  ) : (
    <OwnToasts>{content}</OwnToasts>
  );
};
