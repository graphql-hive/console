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
    expect(screen.getByText(/^142 ms · \d+ B$/)).toBeTruthy();

    fireEvent.click(screen.getByRole('tab', { name: 'JSON' }));

    const editor = screen.getByTestId('editor');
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

    // In a live region, so a screen reader says how the run ended.
    expect(screen.getByRole('status').textContent).toBe('200');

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

  it('lists subscription events as a table and clears them', () => {
    const event = (status: string, at: number) => ({
      at,
      result: JSON.stringify({ data: { orderUpdated: { status } } }),
    });
    const { store } = renderWithProvider(<ResponsePane />, {
      store: storeShowing({
        subscription: 'stopped',
        events: [event('SHIPPED', 2), event('PAID', 1)],
      }),
    });

    expect(screen.getByRole('tab', { name: 'Events' }).getAttribute('aria-selected')).toBe('true');
    expect(screen.getByText('Stopped')).toBeTruthy();
    expect(screen.getByText('2 events')).toBeTruthy();
    expect(screen.getByRole('columnheader', { name: 'status' })).toBeTruthy();
    expect(screen.getByText('"SHIPPED"')).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: 'Clear' }));

    expect(store.getState().events).toEqual([]);
    expect(screen.queryByText('"SHIPPED"')).toBeNull();
  });

  it('brings the Preflight tab forward when the script failed, with a way back to it', () => {
    const { store } = renderWithProvider(<ResponsePane />, {
      store: storeShowing({
        status: 'error',
        errorKind: 'not-sent',
        error: 'TypeError: token is undefined',
        preflightEnabled: true,
        preflight: { state: 'failed', test: false, durationMs: 212 },
        responseView: 'preflight',
        responseViewPicked: true,
        preflightLogs: [
          { at: 1, level: 'error', message: 'TypeError: token is undefined', line: 12 },
        ],
      }),
    });

    expect(screen.getByRole('tab', { name: 'Preflight' }).getAttribute('aria-selected')).toBe(
      'true',
    );
    expect(screen.getByText('Not sent')).toBeTruthy();
    expect(screen.getByText('TypeError: token is undefined (line 12)')).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: 'Open the preflight script' }));

    expect(store.getState().preflightOpen).toBe(true);
  });

  it('draws the query plan a response carries, and says so when it carries none', () => {
    const queryPlan = {
      kind: 'QueryPlan',
      node: { kind: 'Fetch', serviceName: 'carts', operation: '{ cart { id } }' },
    };
    const store = storeShowing({
      response: JSON.stringify({ data: {}, extensions: { queryPlan } }),
      data: { queryPlan: {} },
    });
    renderWithProvider(<ResponsePane />, { store });

    fireEvent.click(screen.getByRole('tab', { name: 'Query plan' }));

    expect(screen.getByText('1 fetch')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: /carts/ }));
    expect(screen.getByRole('region', { name: 'carts fetch' })).toBeTruthy();

    act(() => store.setState({ response: JSON.stringify({ data: {} }) }));

    expect(screen.getByText('This response has no query plan.')).toBeTruthy();
  });
});
