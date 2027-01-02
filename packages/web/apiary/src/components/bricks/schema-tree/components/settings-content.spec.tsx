import { describe, expect, it } from 'vitest';
import { screen } from '@testing-library/react';
import { renderWithProvider } from '../../../../test-utils/render-with-provider';
import { SettingsContent } from './settings-content';

describe('SettingsContent', () => {
  it('hides insertion settings for a browse-only tree', () => {
    renderWithProvider(<SettingsContent showInsertion={false} />);

    expect(screen.queryByText('Object field insertion')).toBeNull();
    expect(screen.getByText('Show return types')).toBeDefined();
  });
});
