import type { OperationCollection } from '../components/bricks/operations-list/operations-list';
import type { ApiaryConnection, ApiaryDefaults } from '../state/apiary-provider';
import type { HeaderPair, RecentRun, SavedHeaders } from '../store/slices/execution/types';
import { settingsDefaults } from '../store/slices/settings/settings-slice';
import type { RequestSettings } from '../store/slices/settings/types';
import type { ApiaryOnChange } from '../store/store/notify-changes';
import {
  parseSavedCollections,
  parseSavedDocuments,
  parseSavedHeaders,
  parseSavedRecentRuns,
  parseSavedSettings,
  type ApiarySettings,
  type SavedDocuments,
} from '../store/store/saved-state';

/** A collection as the old Laboratory takes it, which is what the gateway and router send. */
export type LaboratoryCollection = {
  id: string;
  name: string;
  operations: readonly {
    id: string;
    name: string;
    query: string;
    variables?: string;
    /** A JSON object of header names and values, as text. */
    headers?: string;
    extensions?: string;
  }[];
};

/** What a server hands the page. All of it is JSON, so it can be written into the HTML. */
export type RenderApiaryOptions = {
  /** Where operations go. The page's own URL without it. */
  endpoint?: string;
  subscriptionsEndpoint?: string;
  /** Request settings the server starts everyone at. A person's own change wins over them. */
  settings?: Partial<RequestSettings>;
  /** Collections from the server's config. They are shown read-only. */
  defaultCollections?: readonly LaboratoryCollection[];
  /** A preflight script runs only once its reader has approved its text. */
  requirePreflightApproval?: boolean;
  /** Copy link can also make a link that carries the document's headers. */
  shareHeaders?: boolean;
};

/** What the page keeps in the browser, as read back and checked. A key is there only if stored. */
export type Saved = {
  documents?: SavedDocuments;
  recentRuns?: RecentRun[];
  environment?: string;
  headers?: SavedHeaders;
  preflightScript?: string;
  preflightEnabled?: boolean;
  preflightApprovedScript?: string;
  settings?: Partial<ApiarySettings>;
  collections?: OperationCollection[];
};

export type PageStorage = {
  /** The stored value, or undefined for nothing stored, bad JSON or storage that is blocked. */
  read: (key: keyof Saved) => unknown;
  /** Stores the value. Undefined removes the key. Failing to store is ignored. */
  write: (key: keyof Saved, value: unknown) => void;
};

/**
 * The browser's storage for one page. Keys carry the page's path, so two endpoints on one origin
 * do not share documents or tokens.
 */
export const pageStorage = (storage: () => Storage, pathname: string): PageStorage => {
  const name = (key: string) => `apiary:${pathname}:${key}`;
  return {
    read: key => {
      try {
        const text = storage().getItem(name(key));
        return text === null ? undefined : (JSON.parse(text) as unknown);
      } catch {
        return undefined;
      }
    },
    write: (key, value) => {
      try {
        if (value === undefined) storage().removeItem(name(key));
        else storage().setItem(name(key), JSON.stringify(value));
      } catch {
        // Blocked or full storage: the page works, and keeps nothing.
      }
    },
  };
};

const typed = <T>(value: unknown, type: 'string' | 'boolean') =>
  typeof value === type ? (value as T) : undefined;

/** Everything stored for the page, with anything that does not fit left out. */
export const readSaved = ({ read }: PageStorage): Saved => {
  const headers = read('headers');
  const settings = read('settings');
  const collections = read('collections');
  const recentRuns = read('recentRuns');
  const saved: Saved = {
    documents: parseSavedDocuments(read('documents')),
    recentRuns: recentRuns === undefined ? undefined : parseSavedRecentRuns(recentRuns),
    environment: typed<string>(read('environment'), 'string'),
    headers: headers === undefined ? undefined : parseSavedHeaders(headers),
    preflightScript: typed<string>(read('preflightScript'), 'string'),
    preflightEnabled: typed<boolean>(read('preflightEnabled'), 'boolean'),
    preflightApprovedScript: typed<string>(read('preflightApprovedScript'), 'string'),
    settings: settings === undefined ? undefined : parseSavedSettings(settings),
    collections: collections === undefined ? undefined : parseSavedCollections(collections),
  };
  for (const key of Object.keys(saved) as (keyof Saved)[]) {
    if (saved[key] === undefined) delete saved[key];
  }
  return saved;
};

const headerPairs = (text: string | undefined): HeaderPair[] => {
  if (typeof text !== 'string' || !text.trim()) return [];
  try {
    const parsed: unknown = JSON.parse(text);
    if (typeof parsed !== 'object' || parsed === null || Array.isArray(parsed)) return [];
    return Object.entries(parsed).flatMap(([name, value]) =>
      typeof value === 'string' ? [{ name, value, enabled: true }] : [],
    );
  } catch {
    return [];
  }
};

// What the server sends is its config as written, so a missing list is treated as an empty one.
const listOf = <T>(value: readonly T[] | undefined): readonly T[] =>
  Array.isArray(value) ? (value as readonly T[]) : [];

/** The server's collections in Apiary's shape. Their header text becomes header rows. */
export const configCollections = (
  collections: RenderApiaryOptions['defaultCollections'],
): OperationCollection[] =>
  listOf(collections).map(collection => ({
    id: String(collection.id),
    name: String(collection.name),
    readOnly: true,
    operations: listOf(collection.operations).map(operation => ({
      id: String(operation.id),
      name: String(operation.name),
      query: typeof operation.query === 'string' ? operation.query : '',
      variables: typeof operation.variables === 'string' ? operation.variables : undefined,
      headers: headerPairs(operation.headers),
      extensions: typeof operation.extensions === 'string' ? operation.extensions : undefined,
    })),
  }));

/**
 * The provider's props for a page: the server's options, with what the person stored over them.
 * An option the server left out adds no key, so Apiary's own default applies.
 */
export const toProviderConfig = (
  options: RenderApiaryOptions,
  saved: Saved,
  /** The page's URL without its query and hash. */
  pageUrl: string,
): { connection: ApiaryConnection; defaults: ApiaryDefaults } => {
  const connection: ApiaryConnection = {
    endpoint: options.endpoint ? new URL(options.endpoint, pageUrl).href : pageUrl,
  };
  if (options.subscriptionsEndpoint) {
    connection.subscriptionsEndpoint = new URL(options.subscriptionsEndpoint, pageUrl).href;
  }

  const { documents, settings, ...kept } = saved;
  const defaults: ApiaryDefaults = { ...kept };
  delete (defaults as Saved).collections;
  // Stored documents are the start even when every one was closed.
  if (documents) {
    defaults.documents = documents.documents;
    defaults.activeDocumentId = documents.activeDocumentId;
  }
  if (options.settings || settings) defaults.settings = { ...options.settings, ...settings };
  if (options.defaultCollections?.length) defaults.panelTab = 'operations';
  return { connection, defaults };
};

/** The settings a person changed: those that differ from where the server started them. */
export const changedSettings = (
  settings: ApiarySettings,
  host: Partial<RequestSettings> = {},
): Partial<ApiarySettings> | undefined => {
  const start: ApiarySettings = { ...settingsDefaults, ...host };
  const changed = Object.fromEntries(
    Object.entries(settings).filter(([key, value]) => value !== start[key as keyof ApiarySettings]),
  );
  return Object.keys(changed).length ? changed : undefined;
};

/** Stores each change as it happens. */
export const storeChanges = (
  { write }: PageStorage,
  host: Partial<RequestSettings> | undefined,
): Required<ApiaryOnChange> => ({
  documents: saved => write('documents', saved),
  recentRuns: runs => write('recentRuns', runs),
  environment: environment => write('environment', environment),
  headers: headers => write('headers', headers),
  preflightScript: script => write('preflightScript', script),
  preflightEnabled: enabled => write('preflightEnabled', enabled),
  preflightApprovedScript: script => write('preflightApprovedScript', script),
  settings: settings => write('settings', changedSettings(settings, host)),
});
