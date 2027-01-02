import { describe, expect, it } from 'vitest';
import { createApiaryStore } from '../../store/create-apiary-store';
import { parseSavedDocuments, type SavedDocuments } from '../../store/saved-state';
import { isUnsaved } from './types';

const create = () => createApiaryStore({ initialState: { query: '{ first }' } });

describe('open documents', () => {
  it('gives each document its own text and last response', () => {
    const store = create();
    const first = store.getState().activeDocumentId!;
    store.setState({ response: '{"data":{}}', durationMs: 12 });

    store.getState().openDocument();
    expect(store.getState()).toMatchObject({ query: '', response: '', durationMs: undefined });
    store.getState().setQuery('{ second }');

    store.getState().selectDocument(first);
    expect(store.getState()).toMatchObject({
      query: '{ first }',
      response: '{"data":{}}',
      durationMs: 12,
    });
    expect(store.getState().documents.map(document => document.query)).toEqual([
      '{ first }',
      '{ second }',
    ]);
  });

  it('shows a neighbor when the document on screen is closed, and nothing when it was the last', () => {
    const store = create();
    const first = store.getState().activeDocumentId!;
    store.getState().openDocument();
    const second = store.getState().activeDocumentId!;

    store.getState().closeDocument(second);
    expect(store.getState()).toMatchObject({ activeDocumentId: first, query: '{ first }' });

    store.getState().closeDocument(first);
    expect(store.getState()).toMatchObject({
      activeDocumentId: undefined,
      query: '',
      documents: [],
    });
  });

  it('hands the open documents over without their responses, to start from next time', () => {
    let saved: SavedDocuments | undefined;
    const before = createApiaryStore({
      initialState: { query: '{ first }' },
      onChange: { documents: next => (saved = next) },
    });
    before.setState({ response: '{"data":{}}' });
    before.getState().openDocument();
    before.getState().setQuery('{ second }');

    const after = createApiaryStore({
      initialState: { query: '{ seeded }', ...parseSavedDocuments(structuredClone(saved)) },
    });

    expect(after.getState().documents.map(document => document.query)).toEqual([
      '{ first }',
      '{ second }',
    ]);
    expect(after.getState()).toMatchObject({ query: '{ second }', response: '' });

    after.getState().openDocument();
    expect(new Set(after.getState().documents.map(document => document.id)).size).toBe(3);
  });

  it('knows when a document opened from a collection differs from what was saved', () => {
    const store = create();
    store
      .getState()
      .openOperation({ query: '{ saved }', saved: { collectionId: 'c', operationId: 'o' } });
    const id = store.getState().activeDocumentId!;
    expect(isUnsaved(store.getState())).toBe(false);

    store.getState().setQuery('{ edited }');
    expect(isUnsaved(store.getState())).toBe(true);

    // The copy travels with the document when another takes its place, and saving brings it level.
    store.getState().openDocument();
    const entry = () => store.getState().documents.find(document => document.id === id)!;
    expect(isUnsaved(entry())).toBe(true);
    store.getState().markSaved(id, { collectionId: 'c', operationId: 'o' });
    expect(isUnsaved(entry())).toBe(false);
    expect(isUnsaved(store.getState())).toBe(false);
  });

  // The document on screen keeps its saved copy at the top of the store, the others in their
  // entries, so a change the host makes to a collection has to reach both.
  it('follows a renamed or deleted operation into the documents saved there', () => {
    const store = create();
    const open = (operationId: string) =>
      store
        .getState()
        .openOperation({ query: `{ ${operationId} }`, saved: { collectionId: 'c', operationId } });
    open('a');
    const behind = store.getState().activeDocumentId!;
    open('b');
    const onScreen = store.getState().activeDocumentId!;
    const titleOf = (id: string) => store.getState().documents.find(d => d.id === id)?.title;
    const copyOf = (id: string) => store.getState().documents.find(d => d.id === id)?.savedCopy;

    store.getState().retitleSaved({ collectionId: 'c', operationId: 'b' }, 'Renamed');
    store.getState().retitleSaved({ collectionId: 'c', operationId: 'a' }, 'Other');
    expect([titleOf(onScreen), titleOf(behind)]).toEqual(['Renamed', 'Other']);

    store.getState().forgetSaved({ collectionId: 'c', operationId: 'b' });
    expect(store.getState().savedCopy).toBeUndefined();
    expect(copyOf(behind)).toBeDefined();

    store.getState().forgetSaved({ collectionId: 'c' });
    expect(copyOf(behind)).toBeUndefined();
  });

  it('brings a saved operation that is already open to the front, without opening it twice', () => {
    const store = create();
    const saved = { collectionId: 'c', operationId: 'o' };
    store.getState().openOperation({ query: '{ saved }', saved });
    const id = store.getState().activeDocumentId!;
    store.getState().openDocument();

    store.getState().openOperation({ query: '{ saved }', saved });

    expect(store.getState().documents).toHaveLength(3);
    expect(store.getState().activeDocumentId).toBe(id);
  });

  it('shows the tab to the right when the one on screen is closed, and stays put for another', () => {
    const store = createApiaryStore();
    store.getState().openDocument();
    store.getState().openDocument();
    const [first, second, third] = store.getState().documents.map(document => document.id);
    store.getState().selectDocument(second!);

    store.getState().closeDocument(second!);
    expect(store.getState().activeDocumentId).toBe(third);

    store.getState().closeDocument(first!);
    expect(store.getState().activeDocumentId).toBe(third);
    expect(store.getState().documents).toHaveLength(1);
  });

  it('trims a new name, and takes a blank one as no name', () => {
    const store = create();
    const id = store.getState().activeDocumentId!;
    const title = () => store.getState().documents.find(document => document.id === id)?.title;

    store.getState().renameDocument(id, '  Orders  ');
    expect(title()).toBe('Orders');

    store.getState().renameDocument(id, '   ');
    expect(title()).toBeUndefined();
  });

  // A run writes to the tab on screen, so it must not outlive a change of tab.
  it('stops the run when another tab is shown', async () => {
    let signal: AbortSignal | undefined;
    let release = () => {};
    const store = createApiaryStore({
      transport: {
        execute: (_request, options) => {
          signal = options?.signal;
          return (async function* () {
            await new Promise<void>(resolve => (release = resolve));
            yield { data: { late: true } };
          })();
        },
      },
    });
    store.getState().setQuery('{ late }');

    const run = store.getState().execute();
    store.getState().openDocument();
    release();
    await run;

    expect(signal?.aborted).toBe(true);
    expect(store.getState().response).toBe('');
  });
});
