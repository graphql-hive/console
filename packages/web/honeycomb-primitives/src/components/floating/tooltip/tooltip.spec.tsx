import { describe, expect, it } from 'vitest';
import { render, screen } from '@testing-library/react';
import { Tooltip } from './tooltip';

const description = (element: HTMLElement) =>
  document.getElementById(element.getAttribute('aria-describedby') ?? '')?.textContent;

describe('Tooltip', () => {
  it('describes the control with its text when asked, without being hovered', () => {
    render(
      <Tooltip title="Read-only" content="Ask an owner for access." describes>
        <button type="button">Publish</button>
      </Tooltip>,
    );

    expect(description(screen.getByRole('button', { name: 'Publish' }))).toBe(
      'Read-only Ask an owner for access.',
    );
  });

  it('leaves the control undescribed otherwise, as a tip that repeats the name would read twice', () => {
    render(
      <Tooltip content="Copy">
        <button type="button">Copy</button>
      </Tooltip>,
    );

    expect(screen.getByRole('button').hasAttribute('aria-describedby')).toBe(false);
  });
});
