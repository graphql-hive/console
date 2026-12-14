import { useEffect, useRef, useState, type ReactNode } from 'react';
import type { GraphQLSchema } from 'graphql';
import type { StateStorage } from 'zustand/middleware';
import type { StoreApi } from 'zustand/vanilla';
import { createApiaryStore, type AppState, type Transport, type TransportFactory } from '../store';
import { ApiaryStoreContext } from './apiary-store-context';
import { NotifyContext, type Notify } from './notify-context';
import { OwnToasts } from './own-toasts';

type ProviderConfig = {
  endpoint?: string;
  headers?: Record<string, string>;
  schema?: GraphQLSchema;
  /** Introspect the endpoint on mount and when it changes. Skipped when a schema prop is given. */
  autoConnect?: boolean;
  /** Seeded once. Later changes are ignored so edits are never clobbered. */
  defaultQuery?: string;
  defaultVariables?: string;
  /** The preflight script the host has stored. Seeded once, like the query. */
  defaultPreflightScript?: string;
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

const shallowEqual = (
  a: Record<string, string> | undefined,
  b: Record<string, string> | undefined,
) => {
  if (a === b) return true;
  if (!a || !b) return false;

  const keys = Object.keys(a);
  return keys.length === Object.keys(b).length && keys.every(key => a[key] === b[key]);
};

/**
 * Creates the store every Apiary component reads. Config props seed the store once; endpoint, headers and schema also
 * follow later prop changes.
 */
export const ApiaryProvider = ({
  children,
  store: providedStore,
  notify,
  endpoint,
  headers,
  schema,
  autoConnect,
  defaultQuery,
  defaultVariables,
  defaultPreflightScript,
  transport,
  fetch,
  persist,
  storage,
  storageKey,
  documentsStorageKey,
}: ApiaryProviderProps) => {
  // Built unconditionally so the hook order never depends on a prop, then
  // discarded when the caller brought their own. Reading `store` off state
  // instead would freeze the first one passed.
  // eslint-disable-next-line react/hook-use-state
  const [ownStore] = useState(() =>
    createApiaryStore({
      persist,
      storage,
      storageKey,
      documentsStorageKey,
      transport,
      fetch,
      initialState: {
        endpoint,
        headers,
        schema,
        query: defaultQuery,
        variables: defaultVariables,
        preflightScript: defaultPreflightScript,
      },
    }),
  );

  const store = providedStore ?? ownStore;
  const synced = useRef({ endpoint, headers, schema });

  useEffect(() => {
    // Compared against the previous prop, not against store state: comparing
    // against state would re-assert the prop over a user's own edits.
    const previous = synced.current;
    synced.current = { endpoint, headers, schema };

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
  }, [store, providedStore, endpoint, headers, schema]);

  // Declared after the sync above, so the store already holds a new endpoint.
  // The props type rules out autoConnect alongside a provided store.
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
