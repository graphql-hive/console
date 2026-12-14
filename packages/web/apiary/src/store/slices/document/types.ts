import type { HttpExchange } from '../../transport/types';
import type { ExecutionErrorKind } from '../execution/types';

/**
 * A field (or one of its arguments) to toggle, addressed by root operation plus
 * a field-name path. When `argument` is set, the field at `path` gets that
 * argument toggled on or off instead of the field itself.
 */
export type ToggleFieldTarget = {
  rootOperation: 'query' | 'mutation' | 'subscription';
  path: string[];
  argument?: string;
};

/**
 * A one-shot selection request. `anchor`/`head` are equal for a plain caret or
 * span a range to select (e.g. a placeholder to type over). The `nonce` lets
 * the editor apply the move exactly once without a feedback loop.
 */
export type PendingSelection = { anchor: number; head: number; nonce: number };

/**
 * One open document: what was typed and the last run. The active document's live values are the
 * store's own fields (`query`, `response` and the rest); its entry here is refreshed when another
 * document takes its place.
 */
export type OpenDocument = {
  id: string;
  /** A name the user gave the tab. Without one the tab is named after the document's first operation. */
  title?: string;
  query: string;
  variables: string;
  operationName?: string;
  cursor: number;
  response: string;
  error?: string;
  errorKind?: ExecutionErrorKind;
  durationMs?: number;
  exchange?: HttpExchange;
};

export type DocumentSlice = {
  /** Every open document, in tab order. */
  documents: OpenDocument[];
  /** The document on screen. Undefined when every document is closed. */
  activeDocumentId?: string;
  /** Opens an empty document and shows it. */
  openDocument: () => void;
  /** Opens an operation from somewhere else, such as a collection, in a document of its own. */
  openOperation: (operation: { query: string; variables?: string; title?: string }) => void;
  /** Shows another open document. A run in flight is stopped. */
  selectDocument: (id: string) => void;
  /** Closes a document. Closing the one on screen shows the one after it, else the one before. */
  closeDocument: (id: string) => void;
  /** Names a document's tab. An empty name goes back to the name of its first operation. */
  renameDocument: (id: string, title: string) => void;
  query: string;
  variables: string;
  operationName?: string;
  cursor: number;
  pendingSelection?: PendingSelection;
  setQuery: (query: string) => void;
  setVariables: (variables: string) => void;
  setOperationName: (operationName?: string) => void;
  setCursor: (cursor: number) => void;
  /** Asks the editor to put the caret at an offset, such as the start of an operation. */
  revealAt: (offset: number) => void;
  toggleField: (target: ToggleFieldTarget) => void;
};
