import { fireEvent, render, screen } from '@testing-library/react';
import { sidebars, withCurrent } from '../../../fixtures/navigation';
import { Sidebar } from './sidebar';

// The first match is the section's own link; its pages come after it.
const link = (name: string) => screen.getAllByRole('link', { name })[0]!;

describe('Sidebar', () => {
  it('moves the focus with the arrows, Home and End, past pages that are folded away', () => {
    render(<Sidebar label="Organization" {...withCurrent(sidebars.organization, 'Membership')} />);
    link('Membership').focus();

    fireEvent.keyDown(link('Membership'), { key: 'ArrowDown' });
    expect(document.activeElement).toBe(link('Members'));

    link('Activity').focus();
    fireEvent.keyDown(link('Activity'), { key: 'ArrowDown' });
    expect(document.activeElement).toBe(link('Notifications'));

    fireEvent.keyDown(link('Notifications'), { key: 'ArrowUp' });
    expect(document.activeElement).toBe(link('Activity'));

    fireEvent.keyDown(link('Activity'), { key: 'End' });
    expect(document.activeElement).toBe(link('Subscription'));

    fireEvent.keyDown(link('Subscription'), { key: 'Home' });
    expect(document.activeElement).toBe(link('Dashboard'));
  });

  it('goes to a link on its key, but not while the key is typed in a field', () => {
    const onClick = vi.fn();
    const items = sidebars.project.items.map(item =>
      item.label === 'Composition' ? { ...item, shortcutKey: 'C', onClick } : item,
    );
    render(
      <>
        <input aria-label="Search" />
        <Sidebar label="Project" items={items} />
      </>,
    );

    fireEvent.keyDown(screen.getByRole('textbox', { name: 'Search' }), { key: 'c' });
    expect(onClick).not.toHaveBeenCalled();

    fireEvent.keyDown(document.body, { key: 'c' });
    expect(onClick).toHaveBeenCalledOnce();
    expect(document.activeElement?.getAttribute('data-shortcut')).toBe('C');
  });
});
