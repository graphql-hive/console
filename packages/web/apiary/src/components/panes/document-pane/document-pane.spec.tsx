import { describe, expect, it, vi } from 'vitest';
import { fireEvent, screen } from '@testing-library/react';

vi.mock('../../bricks/editor/editor', () => ({
  Editor: ({
    language,
    value,
    onChange,
  }: {
    language: string;
    value?: string;
    onChange?: (value: string) => void;
  }) => (
    <div>
      <div data-testid="editor" data-language={language}>
        {value}
      </div>
      <button data-testid="editor-change" onClick={() => onChange?.('typed')}>
        change
      </button>
    </div>
  ),
}));

const { createTestStore, renderWithProvider } = await import(
  '../../../test-utils/render-with-provider'
);
const { DocumentPane } = await import('./document-pane');

describe('DocumentPane', () => {
  it('binds the query to a graphql editor', () => {
    renderWithProvider(<DocumentPane />, {
      store: createTestStore({ query: '{ isTest }' }),
    });

    const editor = screen.getByTestId('editor');
    expect(editor.getAttribute('data-language')).toBe('graphql');
    expect(editor.textContent).toBe('{ isTest }');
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

  it('offers stop while a run is in flight', () => {
    const cancel = vi.fn();
    const store = createTestStore();
    store.setState({ status: 'streaming', cancel });
    renderWithProvider(<DocumentPane />, { store });

    fireEvent.click(screen.getByRole('button', { name: 'Stop' }));

    expect(cancel).toHaveBeenCalled();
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
});
