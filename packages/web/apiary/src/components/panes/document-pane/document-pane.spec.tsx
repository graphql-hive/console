import type { ReactNode } from 'react';
import { buildSchema } from 'graphql';
import { describe, expect, it, vi } from 'vitest';
import { fireEvent, screen } from '@testing-library/react';

vi.mock('../../bricks/editor/editor', () => ({
  Editor: ({
    language,
    value,
    onChange,
    startActions,
    extraActions,
  }: {
    language: string;
    value?: string;
    onChange?: (value: string) => void;
    startActions?: ReactNode;
    extraActions?: ReactNode;
  }) => (
    <div>
      <div data-testid="editor" data-language={language}>
        {value}
      </div>
      <button data-testid="editor-change" onClick={() => onChange?.('typed')}>
        change
      </button>
      {startActions}
      {extraActions}
    </div>
  ),
}));

const { createTestStore, renderWithProvider } = await import(
  '../../../test-utils/render-with-provider'
);
const { DocumentPane } = await import('./document-pane');

describe('DocumentPane', () => {
  it('shows the query in the editor', () => {
    renderWithProvider(<DocumentPane />, {
      store: createTestStore({ query: '{ isTest }' }),
    });

    expect(screen.getByTestId('editor').textContent).toBe('{ isTest }');
  });

  it('updates the store query on edit', () => {
    const { store } = renderWithProvider(<DocumentPane />);

    fireEvent.click(screen.getByTestId('editor-change'));

    expect(store.getState().query).toBe('typed');
  });

  it('runs the operation from the Run button', () => {
    const execute = vi.fn();
    const store = createTestStore();
    // Actions are outside ApiaryInitialState by design, so this one is swapped in.
    store.setState({ execute });
    renderWithProvider(<DocumentPane />, { store });

    fireEvent.click(screen.getByRole('button', { name: /^Run/ }));

    expect(execute).toHaveBeenCalled();
  });

  it('opens Variables on the input of a required variable with no value, in place of running', async () => {
    const execute = vi.fn();
    const store = createTestStore({
      schema: buildSchema('type Query { user(id: ID!): String }'),
      query: 'query User($id: ID!) { user(id: $id) }',
    });
    store.setState({ execute });
    renderWithProvider(<DocumentPane />, { store });

    fireEvent.click(screen.getByRole('button', { name: /^Run/ }));

    const input = await screen.findByLabelText('$id');
    await vi.waitFor(() => expect(document.activeElement).toBe(input));
    expect(execute).not.toHaveBeenCalled();
  });

  it('offers stop while a run is in flight', () => {
    const cancel = vi.fn();
    const store = createTestStore();
    store.setState({ status: 'streaming', cancel });
    renderWithProvider(<DocumentPane />, { store });

    fireEvent.click(screen.getByRole('button', { name: 'Stop' }));

    expect(cancel).toHaveBeenCalled();
  });

  it('copies a curl command with env values filled in, as a run would send them', async () => {
    const writeText = vi.fn(() => Promise.resolve());
    Object.defineProperty(navigator, 'clipboard', { value: { writeText }, configurable: true });
    const store = createTestStore({
      query: '{ isTest }',
      endpoint: 'https://{{host}}/graphql',
      environment: 'host=example.com\ntoken=abc',
      headers: { custom: [{ name: 'authorization', value: 'Bearer {{token}}', enabled: true }] },
    });
    renderWithProvider(<DocumentPane />, { store });

    fireEvent.click(screen.getByRole('button', { name: 'Copy as cURL' }));

    await vi.waitFor(() => expect(writeText).toHaveBeenCalled());
    const command = String(writeText.mock.lastCall);
    expect(command).toContain("curl 'https://example.com/graphql'");
    expect(command).toContain("-H 'authorization: Bearer abc'");
    expect(command).not.toContain('{{');
  });

  it('shows how many variables and headers are set', () => {
    const store = createTestStore({
      variables: '{ "upc": "top-1", "first": 2 }',
      providedHeaders: { authorization: 'Bearer abc' },
    });
    renderWithProvider(<DocumentPane />, { store });

    expect(screen.getByRole('group', { name: 'Variables' }).textContent).toContain('2');
    expect(screen.getByRole('group', { name: 'Headers' }).textContent).toContain('1');
  });

  it('keeps Headers open when the last header is turned off', async () => {
    const store = createTestStore({
      headers: { custom: [{ name: 'some', value: 'header2', enabled: true }] },
    });
    renderWithProvider(<DocumentPane />, { store });

    const chip = screen.getByRole('group', { name: 'Headers' });
    fireEvent.click(chip.querySelector('button')!);
    fireEvent.click(await screen.findByRole('switch', { name: 'Send some' }));

    expect(store.getState().customHeaders[0]?.enabled).toBe(false);
    expect(screen.getByRole('switch', { name: 'Send some' })).toBeTruthy();
  });
});
