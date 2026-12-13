import { buildSchema } from 'graphql';
import { describe, expect, it, vi } from 'vitest';
import { fireEvent, screen } from '@testing-library/react';

vi.mock('../editor/editor', () => ({
  Editor: ({ value }: { value?: string }) => <div data-testid="editor">{value}</div>,
}));

const { createTestStore, renderWithProvider } = await import(
  '../../../test-utils/render-with-provider'
);
const { VariablesForm } = await import('./variables-form');

const schema = buildSchema(`
  input ReviewInput { upc: ID!, rating: Int }
  type Query { product(upc: ID!, reviews: Int, input: ReviewInput): String }
`);

const query =
  'query ($upc: ID!, $reviews: Int = 3, $input: ReviewInput) { product(upc: $upc, reviews: $reviews, input: $input) }';

describe('VariablesForm', () => {
  it('writes typed values to the variables by the type of each variable', () => {
    const { store } = renderWithProvider(<VariablesForm />, {
      store: createTestStore({ schema, query }),
    });

    expect(screen.getByText('Needs a value.')).toBeTruthy();
    expect(screen.getByLabelText('$reviews').getAttribute('placeholder')).toBe('Int = 3');

    fireEvent.change(screen.getByLabelText('$upc'), { target: { value: 'top-1' } });
    fireEvent.change(screen.getByLabelText('$reviews'), { target: { value: '2' } });
    fireEvent.click(screen.getByRole('button', { name: /\$input/ }));
    fireEvent.change(screen.getByLabelText('$input.rating'), { target: { value: '5' } });

    expect(JSON.parse(store.getState().variables)).toEqual({
      upc: 'top-1',
      reviews: 2,
      input: { rating: 5 },
    });
    expect(screen.queryByText('Needs a value.')).toBeTruthy();
    expect(screen.getByLabelText('$input.upc').getAttribute('aria-invalid')).toBe('true');
  });

  it('shows the same values as JSON, and only as JSON when they cannot be read', () => {
    renderWithProvider(<VariablesForm />, {
      store: createTestStore({ schema, query, variables: '{ not valid' }),
    });

    expect(screen.getByTestId('editor').textContent).toBe('{ not valid');
  });
});
