import { describe, expect, it } from 'vitest';
import { createApiaryStore } from '../../store/create-apiary-store';
import { createMemoryStorage } from '../../store/persist-settings';

const create = () => createApiaryStore({ persist: false, initialState: { query: '{ first }' } });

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

  it('brings the open documents back on the next visit, without their responses', () => {
    const options = { storage: createMemoryStorage(), documentsStorageKey: 'documents' };
    const before = createApiaryStore({ ...options, initialState: { query: '{ first }' } });
    before.setState({ response: '{"data":{}}' });
    before.getState().openDocument();
    before.getState().setQuery('{ second }');

    const after = createApiaryStore({ ...options, initialState: { query: '{ seeded }' } });

    expect(after.getState().documents.map(document => document.query)).toEqual([
      '{ first }',
      '{ second }',
    ]);
    expect(after.getState()).toMatchObject({ query: '{ second }', response: '' });

    after.getState().openDocument();
    expect(new Set(after.getState().documents.map(document => document.id)).size).toBe(3);
  });
});
