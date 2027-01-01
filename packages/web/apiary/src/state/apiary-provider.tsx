import { useCallback, useEffect, useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import type { GraphQLSchema } from 'graphql';
import type { StoreApi } from 'zustand/vanilla';
import { useLatest } from '@graphql-hive/honeycomb-primitives/hooks/use-latest';
import { sameLabels, type ApiaryLabelsOverride } from '../labels/labels';
import {
  createApiaryStore,
  type ApiaryData,
  type ApiaryOnChange,
  type ApiarySettings,
  type AppState,
  type LabPanelTab,
  type LabView,
  type RecentRun,
  type SavedHeaders,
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
  /** Where subscriptions go when the protocol is `graphql-sse`. The endpoint plus `/stream` without one. */
  subscriptionsEndpoint?: string;
  /**
   * Headers sent with every operation, listed in the headers editor as provided. A person can turn
   * one off or add their own with the same name, and cannot edit it.
   */
  headers?: Record<string, string>;
  /** A schema the host already has. Without one, `setup.autoConnect` introspects the endpoint. */
  schema?: GraphQLSchema;
};

/**
 * Where Apiary starts. Read once when the store is made; later changes are ignored so a person's
 * edits are never overwritten. A value the host loads from a server has to be here before the
 * provider mounts. Each entry that `onChange` also has is what that callback handed over.
 */
export type ApiaryDefaults = {
  query?: string;
  variables?: string;
  /** The tabs open at the start. Takes the place of `query` and `variables`. */
  documents?: readonly SeededDocument[];
  /** The tab on screen at the start, by `id`. The first one without it. */
  activeDocumentId?: string;
  /** A run that has already finished, shown in the response pane. */
  run?: SeededRun;
  recentRuns?: RecentRun[];
  view?: LabView;
  /** The side panel's tab at the start: Schema unless the host opens on Builder or Operations. */
  panelTab?: LabPanelTab;
  /** The preflight script the host has stored. */
  preflightScript?: string;
  /** Whether the script runs before every operation. */
  preflightEnabled?: boolean;
  /** The script text the person last approved, where `data.preflight.requireApproval` is on. */
  preflightApprovedScript?: string;
  /** Env variables, one `name=value` per line. */
  environment?: string;
  /** The person's own headers, and the provided ones they turned off. */
  headers?: Partial<SavedHeaders>;
  settings?: Partial<ApiarySettings>;
};

/** How the store is wired. Read once when the store is made. */
export type ApiarySetup = {
  /** Introspect the endpoint on mount and when it changes. Skipped when a schema is given. */
  autoConnect?: boolean;
  /** Replaces endpoint-based transport selection. */
  transport?: Transport | TransportFactory;
  fetch?: typeof globalThis.fetch;
};

type ProviderConfig = {
  connection?: ApiaryConnection;
  defaults?: ApiaryDefaults;
  /**
   * Called as what is worth keeping changes, for the host to save where it chooses. Apiary stores
   * nothing itself. The latest callbacks are used, so they need not be stable.
   */
  onChange?: ApiaryOnChange;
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
 * Creates the store every Apiary component reads. `defaults` and `setup` are read once; `connection`,
 * `data` and `onChange` are followed as they change.
 */
export const ApiaryProvider = ({
  children,
  store: providedStore,
  notify,
  connection = {},
  defaults = {},
  onChange,
  data,
  labels,
  setup = {},
}: ApiaryProviderProps) => {
  const { endpoint, subscriptionsEndpoint, headers, schema } = connection;
  const latestOnChange = useLatest(onChange);

  // Built unconditionally so the hook order never depends on a prop, then
  // discarded when the caller brought their own. Reading `store` off state
  // instead would freeze the first one passed.
  // eslint-disable-next-line react/hook-use-state
  const [ownStore] = useState(() =>
    createApiaryStore({
      transport: setup.transport,
      fetch: setup.fetch,
      initialState: {
        endpoint,
        subscriptionsEndpoint,
        providedHeaders: headers,
        schema,
        ...defaults,
      },
      onChange: () => latestOnChange.current ?? {},
      data,
      labels,
    }),
  );

  const store = providedStore ?? ownStore;

  // Leaving the page stops what the store has running. Deferred, so the unmount and remount of
  // StrictMode, which a real unmount does not follow with a mount, stops nothing.
  const disposal = useRef<ReturnType<typeof setTimeout>>();
  useEffect(() => {
    clearTimeout(disposal.current);
    return () => {
      disposal.current = setTimeout(() => ownStore.getState().dispose());
    };
  }, [ownStore]);
  const synced = useRef({ endpoint, subscriptionsEndpoint, headers, schema, data, labels });

  // Before paint and before any child's effect, so nothing runs against the old connection.
  useLayoutEffect(() => {
    // Compared against the previous prop, not against store state: comparing
    // against state would re-assert the prop over a user's own edits.
    const previous = synced.current;
    synced.current = { endpoint, subscriptionsEndpoint, headers, schema, data, labels };

    if (providedStore) return;

    if (endpoint !== undefined && endpoint !== previous.endpoint) {
      store.getState().setEndpoint(endpoint);
    }

    if (subscriptionsEndpoint !== previous.subscriptionsEndpoint) {
      store.getState().setSubscriptionsEndpoint(subscriptionsEndpoint);
    }

    // A removed prop clears them, so one endpoint's credentials are never sent to the next.
    if (!shallowEqual(headers, previous.headers)) {
      store.getState().setProvidedHeaders(headers ?? {});
    }

    // Guarded on undefined because setSchema accepts it, so an omitted or
    // still-loading prop would otherwise wipe a schema the user connected to.
    if (schema !== undefined && schema !== previous.schema) {
      store.getState().setSchema(schema);
    }

    // Hosts often pass a fresh object each render, so only a changed entry counts as a change.
    if (data !== undefined && !shallowEqual(data, previous.data)) {
      store.getState().setData(data);
    }

    if (!sameLabels(labels, previous.labels)) {
      store.getState().setLabels(labels);
    }
  }, [store, providedStore, endpoint, subscriptionsEndpoint, headers, schema, data, labels]);

  // Declared after the sync above, so the store already holds a new endpoint.
  // The props type rules out autoConnect alongside a provided store.
  const { autoConnect } = setup;
  useEffect(() => {
    if (!autoConnect || schema) return;
    void store.getState().connect();
  }, [autoConnect, schema, store, endpoint]);

  const latestNotify = useLatest(notify);
  const stableNotify = useCallback<Notify>(toast => latestNotify.current?.(toast), [latestNotify]);

  // The store is outermost, so Apiary's own toasts are named from its labels.
  return (
    <ApiaryStoreContext.Provider value={store}>
      {notify ? (
        <NotifyContext.Provider value={stableNotify}>{children}</NotifyContext.Provider>
      ) : (
        <OwnToasts>{children}</OwnToasts>
      )}
    </ApiaryStoreContext.Provider>
  );
};
