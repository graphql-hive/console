import { themes } from '@graphql-hive/design-tokens';
import type {
  OperationCollection,
  SavedOperation,
} from '../../components/bricks/operations-list/operations-list';
import type { OpenDocument } from '../slices/document/types';
import type { HeaderPair, RecentRun, SavedHeaders } from '../slices/execution/types';
import type {
  LabTheme,
  RequestSettings,
  SettingsSlice,
  ThemeSettings,
} from '../slices/settings/types';
import type { AppState } from './types';

/**
 * What a host keeps of a document: what the user wrote. The response is left out because it can be
 * large and carries the headers that were sent, which may hold a token.
 */
export type SavedDocument = Pick<
  OpenDocument,
  'id' | 'title' | 'query' | 'variables' | 'headers' | 'extensions' | 'operationName' | 'savedCopy'
>;

export type SavedDocuments = { documents: SavedDocument[]; activeDocumentId?: string };

/** The choices a person makes for themselves in Lab settings. */
export type ApiarySettings = Pick<
  SettingsSlice,
  'objectFieldInsertionMode' | 'showFieldTypes' | 'openDocuments'
> &
  RequestSettings &
  ThemeSettings;

const record = (value: unknown): Record<string, unknown> | undefined =>
  typeof value === 'object' && value !== null && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : undefined;

const optional = (value: unknown, type: 'string' | 'number') =>
  value === undefined || typeof value === type;

const isHeaderPair = (value: unknown): value is HeaderPair => {
  const candidate = record(value);
  return (
    candidate !== undefined &&
    typeof candidate.name === 'string' &&
    typeof candidate.value === 'string' &&
    typeof candidate.enabled === 'boolean'
  );
};

// Headers and extensions came after the first release, so a document without them is still good.
const hasContent = (candidate: Record<string, unknown>) =>
  typeof candidate.query === 'string' &&
  typeof candidate.variables === 'string' &&
  optional(candidate.extensions, 'string') &&
  (candidate.headers === undefined ||
    (Array.isArray(candidate.headers) && candidate.headers.every(isHeaderPair)));

const isSavedCopy = (value: unknown) => {
  const candidate = record(value);
  return (
    candidate !== undefined &&
    typeof candidate.collectionId === 'string' &&
    hasContent(candidate) &&
    optional(candidate.operationId, 'string')
  );
};

const isSavedDocument = (value: unknown): value is SavedDocument => {
  const candidate = record(value);
  return (
    candidate !== undefined &&
    typeof candidate.id === 'string' &&
    hasContent(candidate) &&
    optional(candidate.title, 'string') &&
    optional(candidate.operationName, 'string') &&
    (candidate.savedCopy === undefined || isSavedCopy(candidate.savedCopy))
  );
};

const withContent = <T extends { headers?: HeaderPair[]; extensions?: string }>(value: T) => ({
  ...value,
  headers: value.headers ?? [],
  extensions: value.extensions ?? '',
});

const isRecentRun = (value: unknown): value is RecentRun => {
  const candidate = record(value);
  return (
    candidate !== undefined &&
    typeof candidate.at === 'number' &&
    typeof candidate.query === 'string' &&
    typeof candidate.variables === 'string' &&
    typeof candidate.failed === 'boolean' &&
    optional(candidate.name, 'string') &&
    optional(candidate.status, 'number') &&
    optional(candidate.durationMs, 'number')
  );
};

// What a host stored is untrusted: it can be from an older release or edited by hand. Each of these
// takes a parsed value and keeps only what fits, so the defaults win over anything else.

/** Stored documents, checked. Undefined when they cannot be used, so the host's own start applies. */
export const parseSavedDocuments = (stored: unknown): SavedDocuments | undefined => {
  const candidate = record(stored);
  if (!candidate || !Array.isArray(candidate.documents)) return undefined;
  if (!candidate.documents.every(isSavedDocument)) return undefined;
  const ids = new Set(candidate.documents.map(document => document.id));
  if (ids.size !== candidate.documents.length) return undefined;
  return {
    documents: candidate.documents.map(document => ({
      ...withContent(document),
      savedCopy: document.savedCopy && withContent(document.savedCopy),
    })),
    activeDocumentId:
      typeof candidate.activeDocumentId === 'string' && ids.has(candidate.activeDocumentId)
        ? candidate.activeDocumentId
        : candidate.documents[0]?.id,
  };
};

/** Stored recent runs, with any that do not fit dropped. */
export const parseSavedRecentRuns = (stored: unknown): RecentRun[] =>
  Array.isArray(stored) ? stored.filter(isRecentRun) : [];

/** Stored headers, with any that do not fit dropped. */
export const parseSavedHeaders = (stored: unknown): SavedHeaders => {
  const candidate = record(stored);
  return {
    custom: Array.isArray(candidate?.custom) ? candidate.custom.filter(isHeaderPair) : [],
    providedOff: Array.isArray(candidate?.providedOff)
      ? candidate.providedOff.filter(name => typeof name === 'string')
      : [],
  };
};

/** Stored settings, with any that do not fit left out. */
export const parseSavedSettings = (stored: unknown): Partial<ApiarySettings> => {
  const candidate = record(stored);
  if (!candidate) return {};
  const valid: Partial<ApiarySettings> = {};

  if (
    candidate.objectFieldInsertionMode === 'typename' ||
    candidate.objectFieldInsertionMode === 'bare'
  ) {
    valid.objectFieldInsertionMode = candidate.objectFieldInsertionMode;
  }
  if (typeof candidate.showFieldTypes === 'boolean') {
    valid.showFieldTypes = candidate.showFieldTypes;
  }
  if (candidate.openDocuments === 'tabs' || candidate.openDocuments === 'list') {
    valid.openDocuments = candidate.openDocuments;
  }
  if (
    candidate.credentials === 'same-origin' ||
    candidate.credentials === 'include' ||
    candidate.credentials === 'omit'
  ) {
    valid.credentials = candidate.credentials;
  }
  if (
    typeof candidate.timeoutSeconds === 'number' &&
    Number.isFinite(candidate.timeoutSeconds) &&
    candidate.timeoutSeconds >= 0
  ) {
    valid.timeoutSeconds = candidate.timeoutSeconds;
  }
  if (typeof candidate.useGetForQueries === 'boolean') {
    valid.useGetForQueries = candidate.useGetForQueries;
  }
  if (
    candidate.subscriptionProtocol === 'sse' ||
    candidate.subscriptionProtocol === 'graphql-sse' ||
    candidate.subscriptionProtocol === 'ws' ||
    candidate.subscriptionProtocol === 'legacy-ws'
  ) {
    valid.subscriptionProtocol = candidate.subscriptionProtocol;
  }
  if ((themes as readonly unknown[]).includes(candidate.theme)) {
    valid.theme = candidate.theme as LabTheme;
  }
  if (
    candidate.appearance === 'system' ||
    candidate.appearance === 'light' ||
    candidate.appearance === 'dark'
  ) {
    valid.appearance = candidate.appearance;
  }
  return valid;
};

const isSavedOperation = (value: unknown): value is SavedOperation => {
  const candidate = record(value);
  return (
    candidate !== undefined &&
    typeof candidate.id === 'string' &&
    typeof candidate.name === 'string' &&
    typeof candidate.query === 'string' &&
    optional(candidate.variables, 'string') &&
    optional(candidate.extensions, 'string') &&
    (candidate.headers === undefined ||
      (Array.isArray(candidate.headers) && candidate.headers.every(isHeaderPair)))
  );
};

/**
 * Stored collections a person made, for a host that keeps them in the browser. A collection or
 * operation that does not fit is dropped, and so is a second one with an id already seen.
 */
export const parseSavedCollections = (stored: unknown): OperationCollection[] => {
  if (!Array.isArray(stored)) return [];
  const seen = new Set<string>();
  return stored.flatMap(value => {
    const candidate = record(value);
    if (
      !candidate ||
      typeof candidate.id !== 'string' ||
      typeof candidate.name !== 'string' ||
      !Array.isArray(candidate.operations) ||
      seen.has(candidate.id)
    ) {
      return [];
    }
    seen.add(candidate.id);
    const operations = candidate.operations.filter(isSavedOperation);
    return [{ id: candidate.id, name: candidate.name, operations }];
  });
};

export const savedDocuments = (state: AppState): SavedDocuments => ({
  activeDocumentId: state.activeDocumentId,
  // The document on screen is edited in the top-level fields, so its entry is read from there.
  documents: state.documents.map(document => {
    const source = document.id === state.activeDocumentId ? state : document;
    return {
      id: document.id,
      title: document.title,
      query: source.query,
      variables: source.variables,
      headers: source.headers,
      extensions: source.extensions,
      operationName: source.operationName,
      savedCopy: source.savedCopy,
    };
  }),
});

export const savedHeaders = (state: AppState): SavedHeaders => ({
  custom: state.customHeaders,
  providedOff: state.providedHeadersOff,
});

export const savedSettings = (state: AppState): ApiarySettings => ({
  objectFieldInsertionMode: state.objectFieldInsertionMode,
  showFieldTypes: state.showFieldTypes,
  openDocuments: state.openDocuments,
  credentials: state.credentials,
  timeoutSeconds: state.timeoutSeconds,
  useGetForQueries: state.useGetForQueries,
  subscriptionProtocol: state.subscriptionProtocol,
  theme: state.theme,
  appearance: state.appearance,
});
