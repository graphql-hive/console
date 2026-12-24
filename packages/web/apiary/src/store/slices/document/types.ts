import { type OperationKind } from '../../../shared/operation-kinds';
import type { ValuePath } from '../../execution/variable-values';
import type { HttpExchange } from '../../transport/types';
import type { ExecutionErrorKind, HeaderPair } from '../execution/types';

/**
 * A field (or one of its arguments) to toggle, addressed by root operation plus
 * a field-name path. When `argument` is set, the field at `path` gets that
 * argument toggled on or off instead of the field itself.
 */
export type ToggleFieldTarget = {
  rootOperation: OperationKind;
  path: string[];
  argument?: string;
};

/**
 * A one-shot selection request. `anchor`/`head` are equal for a plain caret or
 * span a range to select (e.g. a placeholder to type over). The `nonce` lets
 * the editor apply the move exactly once without a feedback loop.
 */
export type PendingSelection = { anchor: number; head: number; nonce: number };

/** What a document holds that is saved with it. */
export type DocumentContent = {
  query: string;
  variables: string;
  /** The document's own headers, sent over the ones for every document. */
  headers: HeaderPair[];
  /** JSON5, sent as the request's `extensions`. */
  extensions: string;
};

/** Where a document is saved, with what was saved there. */
export type SavedCopy = DocumentContent & {
  collectionId: string;
  /** The host's id for the saved operation. Missing until the host has given it one. */
  operationId?: string;
};

const sameHeaders = (a: readonly HeaderPair[], b: readonly HeaderPair[]) =>
  a.length === b.length &&
  a.every(
    (pair, index) =>
      pair.name === b[index]?.name &&
      pair.value === b[index]?.value &&
      pair.enabled === b[index]?.enabled,
  );

/** Whether a saved document differs from what was saved. A document saved nowhere never does. */
export const isUnsaved = (document: DocumentContent & { savedCopy?: SavedCopy }) =>
  document.savedCopy !== undefined &&
  (document.savedCopy.query !== document.query ||
    document.savedCopy.variables !== document.variables ||
    document.savedCopy.extensions !== document.extensions ||
    !sameHeaders(document.savedCopy.headers, document.headers));

/**
 * One open document: what was typed and the last run. The active document's live values are the
 * store's own fields (`query`, `response` and the rest); its entry here is refreshed when another
 * document takes its place.
 */
export type OpenDocument = DocumentContent & {
  id: string;
  /** A name the user gave the tab. Without one the tab is named after the document's first operation. */
  title?: string;
  operationName?: string;
  cursor: number;
  response: string;
  error?: string;
  errorKind?: ExecutionErrorKind;
  durationMs?: number;
  exchange?: HttpExchange;
  /** Whether the last run was answered with made-up data, with nothing sent. */
  mocked?: boolean;
  /** Set for a document opened from a collection or saved to one. */
  savedCopy?: SavedCopy;
};

export type DocumentSlice = {
  /** Every open document, in tab order. */
  documents: OpenDocument[];
  /** The document on screen. Undefined when every document is closed. */
  activeDocumentId?: string;
  /** Opens an empty document and shows it. */
  openDocument: () => void;
  /** Opens an operation from somewhere else, such as a collection, in a document of its own. */
  openOperation: (operation: {
    query: string;
    variables?: string;
    headers?: HeaderPair[];
    extensions?: string;
    title?: string;
    /** For an operation the host keeps: where, so the tab knows what it would save over. */
    saved?: Pick<SavedCopy, 'collectionId' | 'operationId'>;
  }) => void;
  /** Shows another open document. A run in flight is stopped. */
  selectDocument: (id: string) => void;
  /** Closes a document. Closing the one on screen shows the one after it, else the one before. */
  closeDocument: (id: string) => void;
  /** Names a document's tab. An empty name goes back to the name of its first operation. */
  renameDocument: (id: string, title: string) => void;
  /**
   * Records that a document is now what the host keeps in a collection. Without its content, what
   * the document holds now is what was saved.
   */
  markSaved: (
    id: string,
    where: Pick<SavedCopy, 'collectionId' | 'operationId'> & Partial<DocumentContent>,
  ) => void;
  /**
   * The host deleted a saved operation, or with no `operationId` a whole collection: documents
   * saved there are saved nowhere now, and keep their text.
   */
  forgetSaved: (where: { collectionId: string; operationId?: string }) => void;
  /** The host renamed a saved operation: documents saved there take its name for their tab. */
  retitleSaved: (where: { collectionId: string; operationId: string }, title: string) => void;
  /** The saved copy of the document on screen. */
  savedCopy?: SavedCopy;
  query: string;
  variables: string;
  headers: HeaderPair[];
  extensions: string;
  operationName?: string;
  cursor: number;
  pendingSelection?: PendingSelection;
  /** Drops a selection request the editor has applied, so an editor mounted later does not repeat it. */
  selectionApplied: (applied: PendingSelection) => void;
  setQuery: (query: string) => void;
  setVariables: (variables: string) => void;
  setHeaders: (headers: HeaderPair[]) => void;
  setExtensions: (extensions: string) => void;
  /** Writes one value inside the variables, at the way to it: `['order', 'items', 0]`. */
  setVariableAt: (path: ValuePath, value: unknown) => void;
  /** Takes one item out of a list inside the variables. */
  removeVariableItem: (path: ValuePath, index: number) => void;
  setOperationName: (operationName?: string) => void;
  setCursor: (cursor: number) => void;
  /** Asks the editor to put the caret at an offset, such as the start of an operation. */
  revealAt: (offset: number) => void;
  toggleField: (target: ToggleFieldTarget) => void;
};
