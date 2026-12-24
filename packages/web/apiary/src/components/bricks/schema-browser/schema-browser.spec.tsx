import { describe, expect, it } from 'vitest';
import { fireEvent, screen } from '@testing-library/react';
import { deepTestSchema } from '../../../shared/test-schemas/deep-test-schema';
import { createTestStore, renderWithProvider } from '../../../test-utils/render-with-provider';
import { SchemaBrowser } from './schema-browser';

describe('SchemaBrowser', () => {
  it('goes from the root types into a type and back by the path', () => {
    renderWithProvider(<SchemaBrowser />, { store: createTestStore({ schema: deepTestSchema }) });

    expect(screen.getByText('Root types')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Query' }));
    expect(screen.getByRole('checkbox', { name: 'Add root' })).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: 'Root' }));
    expect(screen.getByText('Root types')).toBeTruthy();
  });

  it('adds a field to the document from its checkbox, and has none when read-only', () => {
    const store = createTestStore({ schema: deepTestSchema });
    const { unmount } = renderWithProvider(<SchemaBrowser />, { store });

    fireEvent.click(screen.getByRole('button', { name: 'Query' }));
    fireEvent.click(screen.getByRole('checkbox', { name: 'Add root' }));
    expect(store.getState().query).toContain('root');
    unmount();

    store.getState().setData({ permissions: { readOnly: true } });
    renderWithProvider(<SchemaBrowser />, { store });
    fireEvent.click(screen.getByRole('button', { name: 'Query' }));
    expect(screen.queryByRole('checkbox')).toBeNull();
  });
});
