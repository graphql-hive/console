import { describe, expect, it, vi } from 'vitest';
import { fireEvent, screen } from '@testing-library/react';

vi.mock('../editor/editor', () => ({
  Editor: ({ value, onChange }: { value?: string; onChange?: (value: string) => void }) => (
    <textarea
      data-testid="raw-editor"
      value={value}
      onChange={event => onChange?.(event.target.value)}
    />
  ),
}));

const { createTestStore, renderWithProvider } = await import(
  '../../../test-utils/render-with-provider'
);
const { HeadersEditor } = await import('./headers-editor');

const toRaw = () => fireEvent.click(screen.getByRole('button', { name: 'JSON' }));

const pair = (name: string, value: string, enabled = true) => ({ name, value, enabled });

describe('HeadersEditor', () => {
  it("shows the person's headers as rows", () => {
    renderWithProvider(<HeadersEditor />, {
      store: createTestStore({ headers: { custom: [pair('authorization', 'Bearer t')] } }),
    });

    expect(screen.getByPlaceholderText('Header')).toHaveProperty('value', 'authorization');
    expect(screen.getByPlaceholderText('Value')).toHaveProperty('value', 'Bearer t');
  });

  it('writes row edits into the store, and keeps a header that is turned off', () => {
    const { store } = renderWithProvider(<HeadersEditor />);

    fireEvent.change(screen.getByPlaceholderText('Header'), { target: { value: 'x-api-key' } });
    fireEvent.change(screen.getByPlaceholderText('Value'), { target: { value: 'abc123' } });
    expect(store.getState().customHeaders).toEqual([pair('x-api-key', 'abc123')]);

    fireEvent.click(screen.getByRole('switch', { name: 'Send x-api-key' }));
    expect(store.getState().customHeaders).toEqual([pair('x-api-key', 'abc123', false)]);
  });

  it("moves the focus to the row that takes a removed one's place", () => {
    renderWithProvider(<HeadersEditor />, {
      store: createTestStore({ headers: { custom: [pair('a', '1'), pair('b', '2')] } }),
    });
    const [first] = screen.getAllByRole('button', { name: 'Remove header' });
    first?.focus();

    fireEvent.click(first!);

    expect(screen.getByPlaceholderText('Header')).toHaveProperty('value', 'b');
    expect(document.activeElement).toBe(screen.getByRole('button', { name: 'Remove header' }));
  });

  it('turns a provided header off without offering to edit or remove it', () => {
    const { store } = renderWithProvider(<HeadersEditor />, {
      store: createTestStore({ providedHeaders: { 'x-client': 'lab' } }),
    });

    expect(screen.getByText('Headers provided for you')).toBeDefined();
    expect(screen.getAllByRole('textbox')).toHaveLength(2);
    fireEvent.click(screen.getByRole('switch', { name: 'Send x-client' }));

    expect(store.getState().providedHeadersOff).toEqual(['x-client']);
  });

  it('accepts json5 in raw mode, and carries the headers that are off past it', () => {
    const { store } = renderWithProvider(<HeadersEditor />, {
      store: createTestStore({ headers: { custom: [pair('x-off', '1', false)] } }),
    });
    toRaw();

    expect(screen.getByTestId('raw-editor')).toHaveProperty('value', '{}');
    fireEvent.change(screen.getByTestId('raw-editor'), {
      target: { value: '{ authorization: "Bearer t", /* note */ }' },
    });

    expect(store.getState().customHeaders).toEqual([
      pair('authorization', 'Bearer t'),
      pair('x-off', '1', false),
    ]);
  });

  it('keeps the last valid headers when raw text is malformed', () => {
    const { store } = renderWithProvider(<HeadersEditor />, {
      store: createTestStore({ headers: { custom: [pair('a', '1')] } }),
    });
    toRaw();

    fireEvent.change(screen.getByTestId('raw-editor'), { target: { value: '{ not valid' } });

    expect(store.getState().customHeaders).toEqual([pair('a', '1')]);
  });
});
