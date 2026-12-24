import { describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import { Tabs } from './tabs';

const tabs = (onClose = vi.fn()) =>
  ['first', 'second'].map(name => ({
    value: name,
    label: name,
    close: { label: `Close ${name}`, onClick: () => onClose(name) },
  }));

describe('document Tabs', () => {
  it('closes the focused tab with Delete', () => {
    const onClose = vi.fn();
    render(<Tabs variant="document" aria-label="Open" defaultValue="first" tabs={tabs(onClose)} />);

    fireEvent.keyDown(screen.getByRole('tab', { name: 'second' }), { key: 'Delete' });

    expect(onClose).toHaveBeenCalledWith('second');
  });

  it('has a tab list that owns the tabs and not their close buttons', () => {
    render(<Tabs variant="document" aria-label="Open" defaultValue="first" tabs={tabs()} />);
    const list = screen.getByRole('tablist', { name: 'Open' });

    expect(list.getAttribute('aria-owns')?.split(' ')).toEqual(
      screen.getAllByRole('tab').map(tab => tab.id),
    );
    const close = screen.getByRole('button', { name: 'Close first', hidden: true });
    expect(close.closest('[role="tablist"]')).toBeNull();
  });
});
