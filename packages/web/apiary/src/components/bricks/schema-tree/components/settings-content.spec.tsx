import { describe, expect, it } from 'vitest';
import { fireEvent, screen } from '@testing-library/react';
import { renderWithProvider } from '../../../../test-utils/render-with-provider';
import { SettingsContent } from './settings-content';

describe('SettingsContent', () => {
  it('toggles return types from the checkbox', () => {
    const { store } = renderWithProvider(<SettingsContent />);

    fireEvent.click(screen.getByRole('checkbox', { name: /show return types/i }));

    expect(store.getState().showFieldTypes).toBe(true);
  });

  it('hides insertion settings for a browse-only tree', () => {
    renderWithProvider(<SettingsContent showInsertion={false} />);

    expect(screen.queryByText('Object field insertion')).toBeNull();
    expect(screen.getByText('Show return types')).toBeDefined();
  });

  // jsdom is not an Apple platform, hence Control rather than Command.
  it('advertises the keyboard shortcut beside the setting', () => {
    renderWithProvider(<SettingsContent />);

    expect(screen.getByLabelText('Control Shift L')).toBeDefined();
  });
});
