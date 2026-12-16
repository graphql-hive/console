import { fireEvent, render, screen } from '@testing-library/react';
import { commandMenuLabels } from '../../../fixtures/labels';
import { search, startingPins } from '../../../fixtures/search';
import { CommandMenu, type CommandMenuItem } from './command-menu';

Element.prototype.scrollIntoView = () => undefined;

const groups = search('acme', startingPins, '', 'all');
const items = groups.flatMap(group => group.items);

function Menu({ onSelect }: { onSelect: (item: CommandMenuItem) => void }) {
  return (
    <CommandMenu
      labels={commandMenuLabels}
      open
      onOpenChange={() => undefined}
      query=""
      onQueryChange={() => undefined}
      groups={groups}
      onSelect={onSelect}
    />
  );
}

const activeOf = (input: HTMLElement) =>
  document.getElementById(input.getAttribute('aria-activedescendant') ?? '');

describe('CommandMenu', () => {
  it('moves the active result with the arrows while the focus stays in the field', async () => {
    render(<Menu onSelect={() => undefined} />);
    const input = await screen.findByRole('combobox', { name: commandMenuLabels.search });
    await vi.waitFor(() => expect(document.activeElement).toBe(input));

    fireEvent.keyDown(input, { key: 'ArrowDown' });
    fireEvent.keyDown(input, { key: 'ArrowDown' });
    fireEvent.keyDown(input, { key: 'ArrowUp' });

    const options = screen.getAllByRole('option');
    expect(activeOf(input)).toBe(options[1]);
    expect(options.map(option => option.getAttribute('aria-selected') === 'true')).toEqual(
      options.map((_, index) => index === 1),
    );
    expect(document.activeElement).toBe(input);
  });

  it('opens the active result with Enter', async () => {
    const onSelect = vi.fn();
    render(<Menu onSelect={onSelect} />);
    const input = await screen.findByRole('combobox', { name: commandMenuLabels.search });

    fireEvent.keyDown(input, { key: 'ArrowDown' });
    fireEvent.keyDown(input, { key: 'Enter' });

    expect(onSelect).toHaveBeenCalledOnce();
    expect(onSelect).toHaveBeenCalledWith(items[1]);
  });
});
