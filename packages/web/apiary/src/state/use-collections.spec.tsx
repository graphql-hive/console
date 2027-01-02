import { describe, expect, it, vi } from 'vitest';
import { act, renderHook } from '@testing-library/react';
import type { ReactNode } from 'react';
import type { ApiaryCollections } from '../store/slices/data/types';
import { createTestStore } from '../test-utils/render-with-provider';
import { ApiaryProvider } from './apiary-provider';
import { useCollections } from './use-collections';

const setup = (onSave: NonNullable<ApiaryCollections['onSave']>) => {
  const notify = vi.fn();
  const store = createTestStore(
    { query: '{ a }' },
    { data: { collections: { list: [{ id: 'c', name: 'Shop', operations: [] }], onSave } } },
  );
  const { result } = renderHook(() => useCollections(), {
    wrapper: ({ children }: { children: ReactNode }) => (
      <ApiaryProvider store={store} notify={notify}>
        {children}
      </ApiaryProvider>
    ),
  });
  const save = () =>
    act(() =>
      result.current.save!(store.getState().activeDocumentId!, { name: 'a', collectionId: 'c' }),
    );
  return { store, notify, save };
};

describe('useCollections', () => {
  it('marks the document saved under the id the host answers with', async () => {
    const { store, notify, save } = setup(() => Promise.resolve({ operationId: 'new' }));

    expect(await save()).toBe(true);
    expect(store.getState().savedCopy).toMatchObject({ collectionId: 'c', operationId: 'new' });
    expect(notify).not.toHaveBeenCalled();
  });

  it('shows a toast and changes nothing when the host refuses', async () => {
    const { store, notify, save } = setup(() => Promise.reject(new Error('no')));

    expect(await save()).toBe(false);
    expect(store.getState().savedCopy).toBeUndefined();
    expect(notify).toHaveBeenCalledWith(expect.objectContaining({ tone: 'danger' }));
  });
});
