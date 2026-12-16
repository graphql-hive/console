import { userEvent } from 'vitest/browser';
import { Tabs } from '@graphql-hive/honeycomb-primitives';
import { render } from '../../../testing/render';

describe('Tabs', () => {
  it('shows the focus ring on the open panel, which is a tab stop', async () => {
    render(
      <Tabs
        aria-label="Insights"
        defaultValue="operations"
        tabs={[
          { value: 'operations', label: 'Operations', content: 'The Operations view.' },
          { value: 'clients', label: 'Clients', content: 'The Clients view.' },
        ]}
      />,
    );

    await userEvent.tab();
    await userEvent.tab();

    const panel = document.activeElement!;
    expect(panel.getAttribute('role')).toBe('tabpanel');
    const { outlineColor, outlineStyle } = getComputedStyle(panel);
    expect(outlineStyle).toBe('solid');
    expect(outlineColor).not.toBe('rgba(0, 0, 0, 0)');
  });
});
