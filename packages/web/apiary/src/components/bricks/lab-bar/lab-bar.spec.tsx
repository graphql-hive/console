import { describe, expect, it } from 'vitest';
import { screen } from '@testing-library/react';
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
});
