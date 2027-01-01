import { parseVariables } from '../../execution/parse-variables';
import { getAt, setAt, variablesText } from '../../execution/variable-values';
import type { AppSliceCreator } from '../../store/types';
import { computeToggle } from './toggle-field';
import type { DocumentContent, DocumentSlice, OpenDocument, SavedCopy } from './types';

const FIRST_ID = 'document-1';

const blank = (id: string): OpenDocument => ({
  id,
  query: '',
  variables: '',
  headers: [],
  extensions: '',
  cursor: 0,
  response: '',
});

// What a document carries with it. Listed in full so loading one clears what the last one set.
const fields = (document: Omit<OpenDocument, 'id'>): Omit<OpenDocument, 'id'> => ({
  query: document.query,
  variables: document.variables,
  headers: document.headers,
  extensions: document.extensions,
  operationName: document.operationName,
  cursor: document.cursor,
  response: document.response,
  error: document.error,
  errorKind: document.errorKind,
  durationMs: document.durationMs,
  exchange: document.exchange,
  mocked: document.mocked,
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

  const show = (documents: OpenDocument[], next: OpenDocument | undefined, front = true) => {
    // A run writes to the document on screen, so it cannot outlive a change of document.
    get().cancel();
    set({
      documents,
      activeDocumentId: next?.id,
      ...fields(next ?? blank('')),
      status: next?.error === undefined ? 'idle' : 'error',
      pendingSelection: undefined,
      // A document that was asked for comes in front of Env variables and the preflight script.
      ...(front ? { extraTab: undefined } : {}),
    });
  };

  return {
    documents: [blank(FIRST_ID)],
    activeDocumentId: FIRST_ID,
    openDocument: () => {
      const document = blank(nextId());
      show([...saved(), document], document);
    },
    openOperation: ({
      query,
      variables = '',
      headers = [],
      extensions = '',
      title,
      saved: where,
    }) => {
      // A saved operation that is already open comes to the front; it does not open twice.
      if (where?.operationId !== undefined) {
        const state = get();
        const open = state.documents.find(document => {
          // The document on screen keeps its saved copy at the top of the store, not in its entry.
          const copy =
            document.id === state.activeDocumentId ? state.savedCopy : document.savedCopy;
          return (
            copy?.collectionId === where.collectionId && copy.operationId === where.operationId
          );
        });
        if (open) {
          get().selectDocument(open.id);
          return;
        }
      }
      const content = { query, variables, headers, extensions };
      const document: OpenDocument = {
        ...blank(nextId()),
        ...content,
        title,
        savedCopy: where && { ...where, ...content },
      };
      show([...saved(), document], document);
    },
    selectDocument: id => {
      if (id === get().activeDocumentId) {
        set({ extraTab: undefined });
        return;
      }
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
      show(rest, rest[index] ?? rest[index - 1], false);
    },
    renameDocument: (id, title) =>
      set({
        documents: get().documents.map(document =>
          document.id === id ? { ...document, title: title.trim() || undefined } : document,
        ),
      }),
    markSaved: (id, where) => {
      const state = get();
      const content = ({ query, variables, headers, extensions }: DocumentContent) => ({
        query,
        variables,
        headers,
        extensions,
      });
      if (id === state.activeDocumentId) {
        set({ savedCopy: { ...content(state), ...where } });
        return;
      }
      set({
        documents: state.documents.map(document =>
          document.id === id
            ? { ...document, savedCopy: { ...content(document), ...where } }
            : document,
        ),
      });
    },
    forgetSaved: where => {
      const state = get();
      const gone = (copy: SavedCopy | undefined) =>
        copy?.collectionId === where.collectionId &&
        (where.operationId === undefined || copy.operationId === where.operationId);
      set({
        documents: state.documents.map(document =>
          gone(document.savedCopy) ? { ...document, savedCopy: undefined } : document,
        ),
        ...(gone(state.savedCopy) ? { savedCopy: undefined } : {}),
      });
    },
    retitleSaved: (where, title) => {
      const state = get();
      const at = (copy: SavedCopy | undefined) =>
        copy?.collectionId === where.collectionId && copy.operationId === where.operationId;
      // The document on screen keeps its saved copy at the top of the store, not in its entry.
      const copyOf = (document: OpenDocument) =>
        document.id === state.activeDocumentId ? state.savedCopy : document.savedCopy;
      set({
        documents: state.documents.map(document =>
          at(copyOf(document)) ? { ...document, title } : document,
        ),
      });
    },
    savedCopy: undefined,
    query: '',
    variables: '',
    headers: [],
    extensions: '',
    operationName: undefined,
    cursor: 0,
    pendingSelection: undefined,
    setQuery: query => set({ query }),
    setVariables: variables => set({ variables }),
    setHeaders: headers => set({ headers }),
    setExtensions: extensions => set({ extensions }),
    setVariableAt: (path, value) => {
      const parsed = parseVariables(get().variables);
      if (!parsed.ok) return;
      set({ variables: variablesText(setAt(parsed.value ?? {}, path, value)) });
    },
    removeVariableItem: (path, index) => {
      const parsed = parseVariables(get().variables);
      if (!parsed.ok) return;
      const values = parsed.value ?? {};
      const list = getAt(values, path);
      if (!Array.isArray(list)) return;
      const kept = (list as unknown[]).filter((_, at) => at !== index);
      set({ variables: variablesText(setAt(values, path, kept)) });
    },
    setOperationName: operationName => set({ operationName }),
    setCursor: cursor => set({ cursor }),
    selectionApplied: applied => {
      if (get().pendingSelection === applied) set({ pendingSelection: undefined });
    },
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
