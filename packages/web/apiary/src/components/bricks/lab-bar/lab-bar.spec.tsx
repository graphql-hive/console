import { describe, expect, it } from 'vitest';
import { fireEvent, screen } from '@testing-library/react';
import { createTestStore, renderWithProvider } from '../../../test-utils/render-with-provider';
import { LabBar } from './lab-bar';

describe('LabBar', () => {
  it('says why Live is off as the description of the switch, not only in a tip', () => {
    renderWithProvider(<LabBar mode />, {
      store: createTestStore({}, { data: { permissions: { liveDisabled: true } } }),
    });

    const group = screen.getByRole('group', { name: 'Where operations are sent' });
    const reason = document.getElementById(group.getAttribute('aria-describedby') ?? '');
    expect(reason?.textContent).toMatch(/no endpoint to send to/);
  });

  it('switches between the two views by their icon-only segments', () => {
    const store = createTestStore();
    renderWithProvider(<LabBar />, { store });

    fireEvent.click(screen.getByRole('button', { name: 'Inline fields' }));
    expect(store.getState().view).toBe('inline');

    fireEvent.click(screen.getByRole('button', { name: 'Side panel' }));
    expect(store.getState().view).toBe('panel');
  });
});
