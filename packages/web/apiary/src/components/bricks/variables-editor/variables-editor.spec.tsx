import { describe, expect, it, vi } from 'vitest';
import { screen } from '@testing-library/react';

vi.mock('../editor/editor', () => ({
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
      <button data-testid="editor-change" onClick={() => onChange?.('{ id: 2 }')}>
        change
      </button>
    </div>
  ),
}));

const { createTestStore, renderWithProvider } = await import(
  '../../../test-utils/render-with-provider'
);
const { VariablesEditor } = await import('./variables-editor');

describe('VariablesEditor', () => {
  it('flags malformed input', () => {
    renderWithProvider(<VariablesEditor />, {
      store: createTestStore({ variables: '{ not valid' }),
    });

    expect(screen.getByRole('alert').textContent).toMatch(/JSON5/);
  });

  it('stays quiet while empty', () => {
    renderWithProvider(<VariablesEditor />);

    expect(screen.queryByRole('alert')).toBeNull();
  });
});
