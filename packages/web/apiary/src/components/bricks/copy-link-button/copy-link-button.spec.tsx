import { describe, expect, it, vi } from 'vitest';
import { fireEvent, screen, waitFor } from '@testing-library/react';
import { decodeSharedOperation } from '../../../store';
import { createTestStore, renderWithProvider } from '../../../test-utils/render-with-provider';
import { CopyLinkButton } from './copy-link-button';

const url = (payload: string) => `https://lab.example.com/?share=${payload}`;

const mockClipboard = () => {
  const writeText = vi.fn((_text: string) => Promise.resolve());
  Object.defineProperty(navigator, 'clipboard', { value: { writeText }, configurable: true });
  return writeText;
};

const copied = async (writeText: ReturnType<typeof mockClipboard>) => {
  await waitFor(() => expect(writeText).toHaveBeenCalled());
  const link = new URL(writeText.mock.calls[0]![0]);
  return decodeSharedOperation(link.searchParams.get('share') ?? '');
};

const withHeaders = () => {
  const store = createTestStore({
    query: '{ isTest }',
    headers: { custom: [{ name: 'x-everyone', value: 'all', enabled: true }] },
  });
  store.getState().setHeaders([{ name: 'authorization', value: 'Bearer abc', enabled: true }]);
  return store;
};

describe('CopyLinkButton', () => {
  it('copies a link to the document, without its headers unless the host allows them', async () => {
    const writeText = mockClipboard();
    renderWithProvider(<CopyLinkButton url={url} />, { store: withHeaders() });

    fireEvent.click(screen.getByRole('button', { name: 'Copy link' }));

    expect(await copied(writeText)).toEqual({ query: '{ isTest }' });
  });

  it('offers a link with the document’s own headers, and never the ones for every document', async () => {
    const writeText = mockClipboard();
    renderWithProvider(<CopyLinkButton url={url} headers />, { store: withHeaders() });

    fireEvent.click(screen.getByRole('button', { name: 'Copy link' }));
    fireEvent.click(await screen.findByRole('menuitem', { name: /Copy link with headers/ }));

    expect(await copied(writeText)).toEqual({
      query: '{ isTest }',
      headers: [{ name: 'authorization', value: 'Bearer abc', enabled: true }],
    });
  });

  it('is off, and says why, when the link would be too long', async () => {
    const random = Array.from({ length: 12_000 }, () => Math.random().toString(36)[2]).join('');
    renderWithProvider(<CopyLinkButton url={url} />, {
      store: createTestStore({ query: `{ ${random} }` }),
    });

    const button = await screen.findByRole('button', {
      name: 'Copy link',
      description: /too long/,
    });
    expect(button.getAttribute('aria-disabled')).toBe('true');
  });
});
