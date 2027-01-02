import { useEffect, useMemo, useSyncExternalStore } from 'react';
import { createRoot } from 'react-dom/client';
import type { StoreApi } from 'zustand/vanilla';
import { CopyLinkButton } from '../components/bricks/copy-link-button/copy-link-button';
import { Lab } from '../components/bricks/lab/lab';
import { ApiaryProvider } from '../state/apiary-provider';
import { useApiaryStore } from '../state/apiary-store-context';
import { decodeSharedOperation } from '../store/share/share-link';
import type { ApiaryData } from '../store/slices/data/types';
import type { AppState } from '../store/store/types';
import { createLocalCollections } from './local-collections';
import { PAGE_ATTR } from './page-attr';
import {
  configCollections,
  pageStorage,
  readSaved,
  storeChanges,
  toProviderConfig,
  type RenderApiaryOptions,
} from './provider-config';
import './page.css';

const SHARE_HASH = '#share=';
const HIVE = ['hive'] as const;
const QUERY_PLAN = {};

/** Opens a share link's operation in a document of its own. Resolves to whether it was one. */
export const openSharedLink = async (store: StoreApi<AppState>, payload: string) => {
  const operation = await decodeSharedOperation(payload);
  if (!operation) return false;
  store.getState().openOperation(operation);
  return true;
};

// Read and cleared before React starts, so the link opens once and a reload does not open it again.
const takeSharedPayload = () => {
  const { hash, pathname, search } = window.location;
  if (!hash.startsWith(SHARE_HASH)) return undefined;
  window.history.replaceState(window.history.state, '', pathname + search);
  return hash.slice(SHARE_HASH.length);
};

const OpenShared = ({ shared }: { shared: { payload?: string } }) => {
  const store = useApiaryStore();
  useEffect(() => {
    const { payload } = shared;
    if (payload === undefined) return;
    shared.payload = undefined;
    void openSharedLink(store, payload);
  }, [store, shared]);
  return null;
};

type PageProps = {
  options: RenderApiaryOptions;
  config: ReturnType<typeof toProviderConfig>;
  onChange: ReturnType<typeof storeChanges>;
  collections: ReturnType<typeof createLocalCollections>;
  shared: { payload?: string };
  pageUrl: string;
};

const Page = ({ options, config, onChange, collections, shared, pageUrl }: PageProps) => {
  const list = useSyncExternalStore(
    collections.store.subscribe,
    () => collections.store.getState().list,
  );
  // The provider compares each entry by reference, so each is new only when it changed.
  const requireApproval = options.requirePreflightApproval;
  const preflight = useMemo(() => ({ requireApproval }), [requireApproval]);
  const saved = useMemo(() => ({ list, ...collections.handlers }), [list, collections.handlers]);
  const data = useMemo<ApiaryData>(
    () => ({ preflight, queryPlan: QUERY_PLAN, collections: saved }),
    [preflight, saved],
  );

  return (
    <ApiaryProvider
      connection={config.connection}
      defaults={config.defaults}
      setup={{ autoConnect: true }}
      onChange={onChange}
      data={data}
    >
      <OpenShared shared={shared} />
      <Lab
        themes={HIVE}
        end={
          // Copying needs the clipboard, which a page served over plain HTTP does not have.
          window.isSecureContext ? (
            <CopyLinkButton
              url={payload => `${pageUrl}${window.location.search}${SHARE_HASH}${payload}`}
              headers={options.shareHeaders}
            />
          ) : undefined
        }
      />
    </ApiaryProvider>
  );
};

/**
 * Puts Lab in an element as the whole page, for a GraphQL server that serves it at its endpoint.
 * What a person writes is kept in the browser's storage, apart for each page path.
 */
export const renderApiary = (element: HTMLElement, options: RenderApiaryOptions = {}) => {
  const { origin, pathname } = window.location;
  const pageUrl = origin + pathname;
  const storage = pageStorage(() => window.localStorage, pathname);
  const saved = readSaved(storage);
  const collections = createLocalCollections({
    config: configCollections(options.defaultCollections),
    saved: saved.collections ?? [],
    save: own => storage.write('collections', own),
  });
  const shared = { payload: takeSharedPayload() };

  element.setAttribute(PAGE_ATTR, '');
  const root = createRoot(element);
  root.render(
    <Page
      options={options}
      config={toProviderConfig(options, saved, pageUrl)}
      onChange={storeChanges(storage, options.settings)}
      collections={collections}
      shared={shared}
      pageUrl={pageUrl}
    />,
  );

  return {
    unmount: () => {
      root.unmount();
      element.removeAttribute(PAGE_ATTR);
    },
  };
};
