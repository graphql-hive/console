import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act, screen, waitFor } from '@testing-library/react';
import { createApiaryStore, encodeSharedOperation } from '../store';
import { openSharedLink, renderApiary } from './render-apiary';

let unmount: (() => void) | undefined;

const mount = async (options: Parameters<typeof renderApiary>[1] = {}) => {
  const element = document.createElement('div');
  document.body.append(element);
  await act(async () => {
    ({ unmount } = renderApiary(element, options));
  });
  return element;
};

const leave = () => {
  act(() => unmount?.());
  unmount = undefined;
};

// jsdom has no secure context, and Copy link is only there in one.
Object.defineProperty(window, 'isSecureContext', { value: true });

beforeEach(() => {
  // Every mount introspects the page's own URL.
  vi.spyOn(globalThis, 'fetch').mockRejectedValue(new Error('offline'));
});

afterEach(() => {
  leave();
  document.body.replaceChildren();
  window.localStorage.clear();
  window.history.replaceState(null, '', '/');
  vi.restoreAllMocks();
});

describe('renderApiary', () => {
  it('puts Copy link and Preflight in the bar', async () => {
    await mount();

    expect(screen.getByRole('button', { name: 'Copy link' })).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Preflight' })).toBeTruthy();
  });

  it('starts a second mount from what the first one left, and cleans up after itself', async () => {
    document.documentElement.setAttribute('data-theme', 'host');
    // A share link is the one way to add a document that needs no editor.
    const payload = await encodeSharedOperation({ query: '{ kept }', title: 'Kept' });
    window.history.replaceState(null, '', `/#share=${payload}`);
    const first = await mount();
    await screen.findByText('Kept');
    leave();

    expect(first.childNodes).toHaveLength(0);
    expect(first.hasAttribute('data-apiary-page')).toBe(false);
    expect(document.documentElement.getAttribute('data-theme')).toBe('host');

    await mount();
    expect(screen.getByText('Kept')).toBeTruthy();
    document.documentElement.removeAttribute('data-theme');
  });

  it('opens the operation in a share link and takes it out of the address', async () => {
    const payload = await encodeSharedOperation({ query: '{ shared }', title: 'Shared with me' });
    window.history.replaceState(null, '', `/graphql?a=1#share=${payload}`);

    await mount();

    await waitFor(() => expect(screen.getByText('Shared with me')).toBeTruthy());
    expect(window.location.hash).toBe('');
    expect(window.location.search).toBe('?a=1');

    const store = createApiaryStore();
    const open = store.getState().documents.length;
    expect(await openSharedLink(store, 'junk')).toBe(false);
    expect(store.getState().documents).toHaveLength(open);
  });
});
