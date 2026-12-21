import { describe, expect, it } from 'vitest';
import { render, screen } from '@testing-library/react';
import { SegmentedControl } from './segmented-control';

const description = (element: HTMLElement) =>
  document.getElementById(element.getAttribute('aria-describedby') ?? '')?.textContent;

describe('SegmentedControl', () => {
  it('names an icon-only segment by its label and describes it with its description', () => {
    render(
      <SegmentedControl
        aria-label="View"
        value="panel"
        onValueChange={() => {}}
        options={[
          {
            value: 'panel',
            label: 'Side panel',
            description: 'Schema beside the document.',
            icon: 'panes-three',
            iconOnly: true,
          },
          { value: 'inline', label: 'Inline fields', icon: 'panes-two', iconOnly: true },
        ]}
      />,
    );

    expect(description(screen.getByRole('button', { name: 'Side panel' }))).toContain(
      'Schema beside the document.',
    );
    expect(
      screen.getByRole('button', { name: 'Inline fields' }).hasAttribute('aria-describedby'),
    ).toBe(false);
  });
});
