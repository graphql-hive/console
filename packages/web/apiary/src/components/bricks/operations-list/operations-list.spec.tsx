import { describe, expect, it, vi } from 'vitest';
import { fireEvent, screen, waitFor } from '@testing-library/react';
import { createTestStore, renderWithProvider } from '../../../test-utils/render-with-provider';
import { OperationsList } from './operations-list';

const list = [
  {
    id: 'storefront',
    name: 'Storefront',
    operations: [
      { id: 'a', name: 'productPage', query: 'query productPage { a }' },
      { id: 'b', name: 'search', query: 'query search { b }' },
    ],
  },
];

const setup = (permissions?: { collectionsReadOnly?: boolean }) => {
  const onRename = vi.fn();
  const onDelete = vi.fn();
  renderWithProvider(<OperationsList />, {
    store: createTestStore(
      {},
      { data: { collections: { list, onRename, onDelete }, permissions } },
    ),
  });
  return { onRename, onDelete };
};

const openActions = async () => {
  fireEvent.click(screen.getByRole('button', { name: 'Storefront actions' }));
  return screen.findByRole('menu');
};

describe('OperationsList collections', () => {
  it('renames a collection in place from its heading', async () => {
    const { onRename } = setup();

    await openActions();
    fireEvent.click(await screen.findByRole('menuitem', { name: 'Rename' }));
    const field = await screen.findByRole('textbox', { name: 'Rename Storefront' });
    fireEvent.change(field, { target: { value: 'Shop' } });
    fireEvent.keyDown(field, { key: 'Enter' });

    await waitFor(() => expect(onRename).toHaveBeenCalledWith('storefront', 'Shop'));
  });

  it('asks before deleting a collection, naming the operations that go with it', async () => {
    const { onDelete } = setup();

    await openActions();
    fireEvent.click(await screen.findByRole('menuitem', { name: 'Delete' }));
    expect(await screen.findByText('Delete Storefront and its 2 operations?')).toBeTruthy();
    expect(onDelete).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole('button', { name: 'Delete' }));

    await waitFor(() => expect(onDelete).toHaveBeenCalledWith('storefront'));
  });

  it('offers nothing on the heading when collections are read only', () => {
    setup({ collectionsReadOnly: true });

    expect(screen.queryByRole('button', { name: 'Storefront actions' })).toBeNull();
  });

  it('leaves a read-only collection alone, and opens its operations as copies', () => {
    const { store } = renderWithProvider(<OperationsList />, {
      store: createTestStore(
        {},
        {
          data: {
            collections: {
              list: [{ ...list[0]!, readOnly: true }],
              onRename: vi.fn(),
              onDelete: vi.fn(),
              onDeleteOperation: vi.fn(),
            },
          },
        },
      ),
    });

    expect(screen.getByRole('img', { name: /^Read-only/ })).toBeTruthy();
    expect(screen.queryByRole('button', { name: 'Storefront actions' })).toBeNull();
    expect(screen.queryByRole('button', { name: 'Delete productPage' })).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: /productPage/ }));
    expect(store.getState()).toMatchObject({ query: 'query productPage { a }' });
    expect(store.getState().savedCopy).toBeUndefined();
  });
});
