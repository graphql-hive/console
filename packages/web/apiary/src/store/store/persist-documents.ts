import type { StateStorage } from 'zustand/middleware';
import type { StoreApi } from 'zustand/vanilla';
import type { OpenDocument } from '../slices/document/types';
import type { RecentRun } from '../slices/execution/types';
import type { AppState } from './types';

const VERSION = 1;

/**
 * What survives a reload of a document: what the user wrote. The response is left out because it
 * can be large and carries the headers that were sent, which may hold a token.
 */
type StoredDocument = Pick<
  OpenDocument,
  'id' | 'title' | 'query' | 'variables' | 'operationName' | 'savedCopy'
>;

type StoredDocuments = {
  version: number;
  activeDocumentId?: string;
  documents: StoredDocument[];
  /** What was sent and how it went, never the response. */
  recentRuns?: RecentRun[];
};

type HydratedDocuments = Pick<
  AppState,
  | 'documents'
  | 'activeDocumentId'
  | 'query'
  | 'variables'
  | 'operationName'
  | 'savedCopy'
  | 'recentRuns'
>;

const isRecentRun = (value: unknown): value is RecentRun => {
  if (typeof value !== 'object' || value === null) return false;
  const candidate = value as Record<string, unknown>;
  return (
    typeof candidate.at === 'number' &&
    typeof candidate.query === 'string' &&
    typeof candidate.variables === 'string' &&
    typeof candidate.failed === 'boolean' &&
    (candidate.name === undefined || typeof candidate.name === 'string') &&
    (candidate.status === undefined || typeof candidate.status === 'number') &&
    (candidate.durationMs === undefined || typeof candidate.durationMs === 'number')
  );
};

const isSavedCopy = (value: unknown) => {
  if (typeof value !== 'object' || value === null) return false;
  const candidate = value as Record<string, unknown>;
  return (
    typeof candidate.collectionId === 'string' &&
    typeof candidate.query === 'string' &&
    typeof candidate.variables === 'string' &&
    (candidate.operationId === undefined || typeof candidate.operationId === 'string')
  );
};

const isStoredDocument = (value: unknown): value is StoredDocument => {
  if (typeof value !== 'object' || value === null) return false;
  const candidate = value as Record<string, unknown>;
  return (
    typeof candidate.id === 'string' &&
    typeof candidate.query === 'string' &&
    typeof candidate.variables === 'string' &&
    (candidate.title === undefined || typeof candidate.title === 'string') &&
    (candidate.savedCopy === undefined || isSavedCopy(candidate.savedCopy)) &&
    (candidate.operationName === undefined || typeof candidate.operationName === 'string')
  );
};

// Stored values are untrusted input, so anything that does not fit is dropped and the defaults win.
const parseStored = (raw: string): StoredDocuments | undefined => {
  try {
    const parsed = JSON.parse(raw) as Partial<StoredDocuments> | null;
    if (!parsed || parsed.version !== VERSION || !Array.isArray(parsed.documents)) return undefined;
    if (!parsed.documents.every(isStoredDocument)) return undefined;
    const ids = new Set(parsed.documents.map(document => document.id));
    if (ids.size !== parsed.documents.length) return undefined;
    return {
      version: VERSION,
      documents: parsed.documents,
      recentRuns: Array.isArray(parsed.recentRuns) ? parsed.recentRuns.filter(isRecentRun) : [],
      activeDocumentId:
        typeof parsed.activeDocumentId === 'string' && ids.has(parsed.activeDocumentId)
          ? parsed.activeDocumentId
          : parsed.documents[0]?.id,
    };
  } catch {
    return undefined;
  }
};

/** The documents open at the last visit, as the state the store starts from. */
export const readStoredDocuments = (
  storage: StateStorage,
  key: string,
): HydratedDocuments | undefined => {
  const raw = storage.getItem(key);
  if (typeof raw !== 'string') return undefined;

  const stored = parseStored(raw);
  if (!stored) return undefined;

  const documents = stored.documents.map(document => ({
    id: document.id,
    title: document.title,
    query: document.query,
    variables: document.variables,
    operationName: document.operationName,
    savedCopy: document.savedCopy,
    cursor: 0,
    response: '',
  }));
  const active = documents.find(document => document.id === stored.activeDocumentId);

  return {
    documents,
    activeDocumentId: active?.id,
    query: active?.query ?? '',
    variables: active?.variables ?? '',
    operationName: active?.operationName,
    savedCopy: active?.savedCopy,
    recentRuns: stored.recentRuns ?? [],
  };
};

const stored = (state: AppState): StoredDocuments => ({
  version: VERSION,
  activeDocumentId: state.activeDocumentId,
  recentRuns: state.recentRuns,
  // The document on screen is edited in the top-level fields, so its entry is read from there.
  documents: state.documents.map(document => {
    const source = document.id === state.activeDocumentId ? state : document;
    return {
      id: document.id,
      title: document.title,
      query: source.query,
      variables: source.variables,
      operationName: source.operationName,
      savedCopy: source.savedCopy,
    };
  }),
});

/** Writes the open documents whenever what the user wrote, or which documents are open, changes. */
export const writeDocumentsOnChange = (
  store: StoreApi<AppState>,
  storage: StateStorage,
  key: string,
) => {
  let lastWritten: string | undefined;

  store.subscribe((state, previous) => {
    if (
      state.documents === previous.documents &&
      state.activeDocumentId === previous.activeDocumentId &&
      state.query === previous.query &&
      state.variables === previous.variables &&
      state.operationName === previous.operationName &&
      state.savedCopy === previous.savedCopy &&
      state.recentRuns === previous.recentRuns
    ) {
      return;
    }
    const value = JSON.stringify(stored(state));
    if (value === lastWritten) return;
    lastWritten = value;
    try {
      void storage.setItem(key, value);
    } catch {
      // Storage that is full or blocked costs the reload, not the session.
    }
  });
};
