import { describe, expect, it, vi } from 'vitest';
import { act, fireEvent, screen } from '@testing-library/react';

vi.mock('../editor/editor', () => ({
  Editor: ({ value }: { value?: string }) => <div data-testid="editor">{value}</div>,
}));

const { createTestStore, renderWithProvider } = await import(
  '../../../test-utils/render-with-provider'
);
const { DocumentGroup } = await import('./document-group');

describe('DocumentGroup', () => {
  it('keeps each open document and shows the picked one', () => {
    const store = createTestStore({ query: '{ first }' });
    renderWithProvider(<DocumentGroup />, { store });

    fireEvent.click(screen.getByRole('button', { name: 'New operation' }));
    expect(screen.getByTestId('editor').textContent).toBe('');
    expect(screen.getAllByRole('tab')).toHaveLength(2);

    fireEvent.click(screen.getAllByRole('tab')[0]!);
    expect(screen.getByTestId('editor').textContent).toBe('{ first }');
  });

  it('is a region with a name', () => {
    renderWithProvider(<DocumentGroup />);

    expect(screen.getByRole('region', { name: 'Operation' })).toBeTruthy();
  });

  it('offers a new operation when the last one is closed', () => {
    renderWithProvider(<DocumentGroup />);

    fireEvent.click(screen.getByRole('button', { name: 'Close Untitled' }));

    expect(screen.getByText('No operation open')).toBeTruthy();
    expect(screen.queryByTestId('editor')).toBeNull();
  });

  it("moves the focus to the tab that takes a closed one's place", () => {
    renderWithProvider(<DocumentGroup />, {
      store: createTestStore({ query: 'query First { a }' }),
    });
    fireEvent.click(screen.getByRole('button', { name: 'New operation' }));
    const close = screen.getByRole('button', { name: 'Close Untitled' });
    close.focus();

    fireEvent.click(close);

    expect(document.activeElement).toBe(screen.getByRole('tab', { name: 'First' }));
  });

  it('names a tab after the first operation, not the one the caret is in, until it is renamed', () => {
    const store = createTestStore({ query: 'query First { a } query Second { b }' });
    renderWithProvider(<DocumentGroup />, { store });
    act(() => store.getState().setOperationName('Second'));

    const tab = screen.getByRole('tab', { name: 'First' });
    fireEvent.doubleClick(tab);
    const field = screen.getByRole('textbox', { name: 'Tab name' });
    fireEvent.change(field, { target: { value: 'Checkout' } });
    fireEvent.keyDown(field, { key: 'Enter' });

    expect(screen.getByRole('tab', { name: 'Checkout' })).toBeTruthy();
    expect(store.getState().documents[0]?.title).toBe('Checkout');
  });
});
