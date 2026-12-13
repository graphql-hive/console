import { describe, expect, it, vi } from 'vitest';
import { act, fireEvent, screen } from '@testing-library/react';
import type { AppState } from '../../../store';

vi.mock('../../bricks/editor/editor', () => ({
  Editor: ({
    language,
    value,
    readOnly,
  }: {
    language: string;
    value?: string;
    readOnly?: boolean;
  }) => (
    <div data-testid="editor" data-language={language} data-readonly={String(!!readOnly)}>
      {value}
    </div>
  ),
}));

const { createTestStore, renderWithProvider } = await import(
  '../../../test-utils/render-with-provider'
);
const { ResponsePane } = await import('./response-pane');

// The last run is an output, not config, so it is set on the store rather than
// seeded through initialState.
const storeShowing = (state: Partial<AppState>) => {
  const store = createTestStore();
  store.setState(state);
  return store;
};

const response = JSON.stringify({ data: { product: { upc: 'top-1' } } });

describe('ResponsePane', () => {
  it('shows the response as a table, then as read-only JSON', () => {
    renderWithProvider(<ResponsePane />, { store: storeShowing({ response, durationMs: 142 }) });

    expect(screen.getByRole('table', { name: 'product' })).toBeTruthy();
    expect(screen.getByText('"top-1"')).toBeTruthy();
    expect(screen.getByText('142 ms')).toBeTruthy();

    fireEvent.click(screen.getByRole('tab', { name: 'JSON' }));

    const editor = screen.getByTestId('editor');
    expect(editor.getAttribute('data-language')).toBe('json5');
    expect(editor.getAttribute('data-readonly')).toBe('true');
    expect(editor.textContent).toBe(response);
  });

  it('copies the response to the clipboard', () => {
    const writeText = vi.fn();
    Object.defineProperty(navigator, 'clipboard', {
      value: { writeText },
      configurable: true,
    });
    renderWithProvider(<ResponsePane />, { store: storeShowing({ response }) });

    fireEvent.click(screen.getByRole('button', { name: 'Copy as JSON' }));

    expect(writeText).toHaveBeenCalledWith(response);
  });

  it('shows the status code and a Headers view for a run over HTTP', () => {
    const exchange = {
      status: 200,
      requestHeaders: { accept: 'application/json' },
      responseHeaders: { 'x-trace-id': 'abc' },
    };
    renderWithProvider(<ResponsePane />, { store: storeShowing({ response, exchange }) });

    expect(screen.getByText('200')).toBeTruthy();

    fireEvent.click(screen.getByRole('tab', { name: 'Headers' }));

    expect(screen.getByRole('table', { name: 'Response headers' })).toBeTruthy();
    expect(screen.getByText('x-trace-id')).toBeTruthy();
    expect(screen.getByRole('table', { name: 'Request headers' })).toBeTruthy();
  });

  it('says why there is no response', () => {
    const { store } = renderWithProvider(<ResponsePane />);
    expect(screen.getByText('Nothing has run yet.')).toBeTruthy();

    act(() => store.setState({ status: 'error', errorKind: 'not-sent', error: 'Bad variables' }));

    expect(screen.getByText('Not sent.')).toBeTruthy();
    expect(screen.getByText('Bad variables')).toBeTruthy();
  });
});
