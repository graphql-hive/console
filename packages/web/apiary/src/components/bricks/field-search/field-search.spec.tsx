import { buildSchema } from 'graphql';
import { describe, expect, it } from 'vitest';
import { fireEvent, screen } from '@testing-library/react';
import { useInstanceAttr } from '../../../state/instance-id';
import { createTestStore, renderWithProvider } from '../../../test-utils/render-with-provider';
import { FieldSearch } from './field-search';

const schema = buildSchema(
  'type Query { user: User users: [User] } type User { id: ID name: String }',
);

describe('FieldSearch', () => {
  it('is a combobox: the arrows move the active option while the field keeps the focus', async () => {
    const { store } = renderWithProvider(<FieldSearch />, {
      store: createTestStore({ schema, query: '{ user { id } }' }),
    });
    fireEvent.click(screen.getByRole('button', { name: 'Find a field' }));
    const field = await screen.findByRole('combobox', { name: 'Find a field' });
    fireEvent.change(field, { target: { value: 'user' } });

    const options = screen.getAllByRole('option');
    expect(field.getAttribute('aria-controls')).toBe(screen.getByRole('listbox').id);
    expect(field.getAttribute('aria-activedescendant')).toBe(options[0]?.id);
    expect(options[0]?.getAttribute('aria-selected')).toBe('true');

    fireEvent.keyDown(field, { key: 'ArrowDown' });
    expect(field.getAttribute('aria-activedescendant')).toBe(options[1]?.id);

    fireEvent.keyDown(field, { key: 'Enter' });
    expect(store.getState().query).toContain('users');
  });

  it('opens from its shortcut', async () => {
    const Placed = () => (
      <div {...useInstanceAttr()}>
        <button type="button">elsewhere</button>
        <FieldSearch />
      </div>
    );
    renderWithProvider(<Placed />, {
      store: createTestStore({ schema, query: '{ user { id } }' }),
    });

    // jsdom is not an Apple platform, so Mod is Control here.
    fireEvent.keyDown(screen.getByRole('button', { name: 'elsewhere' }), {
      key: 'f',
      ctrlKey: true,
      shiftKey: true,
    });

    expect(await screen.findByRole('combobox', { name: 'Find a field' })).toBeTruthy();
  });
});
