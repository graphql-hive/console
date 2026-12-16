import { fireEvent, render, screen } from '@testing-library/react';
import { FilterMenu, type FilterMenuEntry } from './filter-menu';

const items: FilterMenuEntry[] = [
  { id: 'operation', label: 'Operation', panel: <p>Operations go here.</p> },
  { id: 'client', label: 'Client', disabled: true, panel: <p>Clients go here.</p> },
  { id: 'field', label: 'Field', panel: <p>Fields go here.</p> },
  { type: 'divider' },
  {
    id: 'changes',
    type: 'toggle',
    label: 'Only changes',
    checked: false,
    onCheckedChange: () => undefined,
  },
];

const rows = () => [
  ...screen.getByRole('menu', { name: 'Filters' }).querySelectorAll<HTMLElement>('[data-row]'),
];
const tabStops = () => rows().filter(row => row.tabIndex === 0);
const row = (id: string) => rows().find(item => item.dataset.row === id)!;

describe('FilterMenu', () => {
  it('keeps one tab stop, which the arrows, Home and End move past disabled rows', () => {
    render(<FilterMenu label="Filters" items={items} />);
    expect(tabStops()).toEqual([row('operation')]);
    row('operation').focus();

    fireEvent.keyDown(row('operation'), { key: 'ArrowDown' });
    expect(document.activeElement).toBe(row('field'));
    expect(tabStops()).toEqual([row('field')]);

    fireEvent.keyDown(row('field'), { key: 'End' });
    expect(document.activeElement).toBe(row('changes'));

    fireEvent.keyDown(row('changes'), { key: 'ArrowDown' });
    expect(document.activeElement).toBe(row('operation'));

    fireEvent.keyDown(row('operation'), { key: 'ArrowUp' });
    fireEvent.keyDown(row('changes'), { key: 'Home' });
    expect(document.activeElement).toBe(row('operation'));
    expect(tabStops()).toEqual([row('operation')]);
  });

  it('opens the panel of the focused row with the Right arrow', async () => {
    render(<FilterMenu label="Filters" items={items} />);
    row('field').focus();

    fireEvent.keyDown(row('field'), { key: 'ArrowRight' });

    const panel = await screen.findByRole('dialog', { name: 'Field' });
    expect(panel.textContent).toBe('Fields go here.');
  });
});
