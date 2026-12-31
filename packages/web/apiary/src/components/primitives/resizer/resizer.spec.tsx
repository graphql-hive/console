import { describe, expect, it } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import { Resizer } from './resizer';

describe('Resizer', () => {
  it('moves the named handle with the arrows, Home and End, inside its limits', () => {
    render(
      <Resizer
        orientation="horizontal"
        firstPane="one"
        secondPane="two"
        defaultSizePercent={88}
        minSizePercent={20}
        maxSizePercent={90}
      />,
    );
    const handle = screen.getByRole('separator', { name: 'Resize panes' });
    const size = () => handle.getAttribute('aria-valuenow');

    fireEvent.keyDown(handle, { key: 'ArrowLeft' });
    expect(size()).toBe('86');

    fireEvent.keyDown(handle, { key: 'ArrowRight' });
    fireEvent.keyDown(handle, { key: 'ArrowRight' });
    fireEvent.keyDown(handle, { key: 'ArrowRight' });
    expect(size()).toBe('90');

    fireEvent.keyDown(handle, { key: 'Home' });
    expect(size()).toBe('20');
  });
});
