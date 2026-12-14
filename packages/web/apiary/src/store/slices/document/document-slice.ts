import type { AppSliceCreator } from '../../store/types';
import { computeToggle } from './toggle-field';
import type { DocumentSlice, OpenDocument } from './types';

const FIRST_ID = 'document-1';

const blank = (id: string): OpenDocument => ({
  id,
  query: '',
  variables: '',
  cursor: 0,
  response: '',
});

// What a document carries with it. Listed in full so loading one clears what the last one set.
const fields = (document: Omit<OpenDocument, 'id'>): Omit<OpenDocument, 'id'> => ({
  query: document.query,
  variables: document.variables,
  operationName: document.operationName,
  cursor: document.cursor,
  response: document.response,
  error: document.error,
  errorKind: document.errorKind,
  durationMs: document.durationMs,
  exchange: document.exchange,
  savedCopy: document.savedCopy,
});

export const createDocumentSlice: AppSliceCreator<DocumentSlice> = (set, get) => {
  // Counted past the ids in use, which may have come from an earlier visit.
  const nextId = () => {
    const ids = new Set(get().documents.map(document => document.id));
    let count = ids.size + 1;
    while (ids.has(`document-${count}`)) count += 1;
    return `document-${count}`;
  };

  // The active document's entry, brought up to date with what is on screen.
  const saved = (): OpenDocument[] => {
    const state = get();
    return state.documents.map(document =>
      document.id === state.activeDocumentId
        ? { id: document.id, title: document.title, ...fields(state) }
        : document,
    );
  };

  const show = (documents: OpenDocument[], next: OpenDocument | undefined) => {
    // A run writes to the document on screen, so it cannot outlive a change of document.
    get().cancel();
    set({
      documents,
      activeDocumentId: next?.id,
      ...fields(next ?? blank('')),
      status: next?.error === undefined ? 'idle' : 'error',
      pendingSelection: undefined,
    });
  };

  return {
    documents: [blank(FIRST_ID)],
    activeDocumentId: FIRST_ID,
    openDocument: () => {
      const document = blank(nextId());
      show([...saved(), document], document);
    },
    openOperation: ({ query, variables = '', title, saved: where }) => {
      const document: OpenDocument = {
        ...blank(nextId()),
        query,
        variables,
        title,
        savedCopy: where && { ...where, query, variables },
      };
      show([...saved(), document], document);
    },
    selectDocument: id => {
      if (id === get().activeDocumentId) return;
      const documents = saved();
      const next = documents.find(document => document.id === id);
      if (next) show(documents, next);
    },
    closeDocument: id => {
      const documents = saved();
      const index = documents.findIndex(document => document.id === id);
      if (index === -1) return;
      const rest = documents.filter(document => document.id !== id);
      if (id !== get().activeDocumentId) {
        set({ documents: rest });
        return;
      }
      show(rest, rest[index] ?? rest[index - 1]);
    },
    renameDocument: (id, title) =>
      set({
        documents: get().documents.map(document =>
          document.id === id ? { ...document, title: title.trim() || undefined } : document,
        ),
      }),
    markSaved: (id, where) => {
      const state = get();
      if (id === state.activeDocumentId) {
        set({ savedCopy: { query: state.query, variables: state.variables, ...where } });
        return;
      }
      set({
        documents: state.documents.map(document =>
          document.id === id
            ? {
                ...document,
                savedCopy: { query: document.query, variables: document.variables, ...where },
              }
            : document,
        ),
      });
    },
    savedCopy: undefined,
    query: '',
    variables: '',
    operationName: undefined,
    cursor: 0,
    pendingSelection: undefined,
    setQuery: query => set({ query }),
    setVariables: variables => set({ variables }),
    setOperationName: operationName => set({ operationName }),
    setCursor: cursor => set({ cursor }),
    revealAt: offset =>
      set({
        cursor: offset,
        pendingSelection: {
          anchor: offset,
          head: offset,
          nonce: (get().pendingSelection?.nonce ?? 0) + 1,
        },
      }),
    toggleField: target => {
      const { query, cursor, schema, objectFieldInsertionMode } = get();
      if (!schema) return;

      const result = computeToggle({
        query,
        cursor,
        schema,
        target,
        mode: objectFieldInsertionMode,
      });
      if (result.query === query && result.selection === undefined) return;

      if (result.selection === undefined) {
        set({ query: result.query });
        return;
      }
      const nonce = (get().pendingSelection?.nonce ?? 0) + 1;
      set({
        query: result.query,
        pendingSelection: {
          anchor: result.selection.anchor,
          head: result.selection.head,
          nonce,
        },
      });
    },
  };
};
