import { useState } from 'react';
import { fireEvent, render, screen } from '@testing-library/react';
import { clientOptions, subgraphOptions } from '../../../fixtures/filters';
import { clearLabel } from '../../../fixtures/labels';
import { FilterPanel } from './filter-panel';

Element.prototype.scrollIntoView = () => undefined;

function Clients() {
  const [value, setValue] = useState<string[]>([]);
  return (
    <FilterPanel
      kind="items"
      label="Clients"
      options={clientOptions}
      search={{ label: 'Find a client', clearLabel }}
      empty="No client matches."
      value={value}
      onValueChange={setValue}
    />
  );
}

function Subgraphs() {
  const [value, setValue] = useState('');
  return (
    <FilterPanel
      kind="single"
      label="Subgraphs"
      options={subgraphOptions}
      empty="No subgraph matches."
      value={value}
      onValueChange={setValue}
    />
  );
}

const activeOf = (element: HTMLElement) =>
  document.getElementById(element.getAttribute('aria-activedescendant') ?? '');

describe('FilterPanel', () => {
  it('moves the active option from the search field and picks it with Enter', () => {
    render(<Clients />);
    const input = screen.getByRole('combobox', { name: 'Find a client' });
    input.focus();

    fireEvent.keyDown(input, { key: 'ArrowDown' });
    fireEvent.keyDown(input, { key: 'ArrowDown' });
    fireEvent.keyDown(input, { key: 'ArrowUp' });

    const option = screen.getByRole('option', { name: clientOptions[1]!.label });
    expect(activeOf(input)).toBe(option);
    expect(document.activeElement).toBe(input);

    fireEvent.keyDown(input, { key: 'Enter' });
    expect(option.getAttribute('aria-selected')).toBe('true');
    expect(document.activeElement).toBe(input);
  });

  it('picks the active option with Space when the list itself has the focus', () => {
    render(<Subgraphs />);
    const list = screen.getByRole('listbox', { name: 'Subgraphs' });
    list.focus();

    fireEvent.keyDown(list, { key: 'End' });
    fireEvent.keyDown(list, { key: ' ' });

    const last = screen.getByRole('option', { name: subgraphOptions.at(-1)!.label });
    expect(activeOf(list)).toBe(last);
    expect(last.getAttribute('aria-selected')).toBe('true');
  });
});
