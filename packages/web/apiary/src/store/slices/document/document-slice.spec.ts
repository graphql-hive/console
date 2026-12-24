import { describe, expect, it } from 'vitest';
import { createApiaryStore } from '../../store/create-apiary-store';

const threeTabs = () => {
  const store = createApiaryStore();
  store.getState().openDocument();
  store.getState().openDocument();
  const [first, second, third] = store.getState().documents.map(document => document.id);
  return { store, first: first!, second: second!, third: third! };
};

describe('document slice', () => {
  it('shows the tab to the right when the one on screen is closed', () => {
    const { store, second, third } = threeTabs();
    store.getState().selectDocument(second);

    store.getState().closeDocument(second);

    expect(store.getState().activeDocumentId).toBe(third);
  });

  it('stays where it is when another tab is closed', () => {
    const { store, first, third } = threeTabs();

    store.getState().closeDocument(first);

    expect(store.getState().activeDocumentId).toBe(third);
    expect(store.getState().documents).toHaveLength(2);
  });

  it('trims a new name, and takes a blank one as no name', () => {
    const { store, first } = threeTabs();
    const title = () => store.getState().documents.find(document => document.id === first)?.title;

    store.getState().renameDocument(first, '  Orders  ');
    expect(title()).toBe('Orders');

    store.getState().renameDocument(first, '   ');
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
