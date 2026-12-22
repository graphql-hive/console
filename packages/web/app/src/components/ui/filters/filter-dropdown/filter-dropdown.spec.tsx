// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { countNoun, FilterDropdown } from './filter-dropdown';

describe('countNoun', () => {
  it('lowercases the label but keeps acronyms', () => {
    expect(countNoun('Operation name')).toBe('operation name');
    expect(countNoun('HTTP URL')).toBe('HTTP URL');
    expect(countNoun('A')).toBe('a');
  });
});

describe('FilterDropdown count', () => {
  function chip(selected: string[], labelPlural?: string) {
    render(
      <FilterDropdown
        label="HTTP status"
        labelPlural={labelPlural}
        items={selected.map(name => ({ name, values: [] }))}
        selectedItems={selected.map(name => ({ name, values: null }))}
        onChange={vi.fn()}
        onRemove={vi.fn()}
      />,
    );
  }

  it('keeps the acronym in the singular, matching the plural', () => {
    chip(['200'], 'HTTP statuses');
    expect(screen.getByRole('button', { name: '1 HTTP status' })).toBeTruthy();
  });

  it('uses the given plural', () => {
    chip(['200', '400'], 'HTTP statuses');
    expect(screen.getByRole('button', { name: '2 HTTP statuses' })).toBeTruthy();
  });
});

describe('FilterDropdown pick-one', () => {
  const items = [
    { id: 'query', name: 'Query', values: [] },
    { id: 'mutation', name: 'Mutation', values: [] },
  ];

  function chip(selected: string[]) {
    return render(
      <FilterDropdown
        label="Operation type"
        items={items}
        selectedItems={items
          .filter(item => selected.includes(item.id))
          .map(item => ({ ...item, values: null }))}
        onChange={vi.fn()}
        onRemove={vi.fn()}
        singleSelect
      />,
    );
  }

  it('names the picked value on the chip, and counts when there is not exactly one', () => {
    chip(['mutation']);
    expect(screen.getByRole('button', { name: 'Mutation' })).toBeTruthy();
    cleanup();

    chip(['query', 'mutation']);
    expect(screen.getByRole('button', { name: '2 operation types' })).toBeTruthy();
  });

  it('marks the picked row as a checked menuitemcheckbox', async () => {
    // jsdom has no layout, and the virtualized list renders no rows into a zero-size scroller.
    vi.spyOn(HTMLElement.prototype, 'offsetHeight', 'get').mockReturnValue(256);
    vi.spyOn(HTMLElement.prototype, 'offsetWidth', 'get').mockReturnValue(256);
    chip(['mutation']);
    fireEvent.click(screen.getByRole('button', { name: 'Mutation' }));
    expect(
      await screen.findByRole('menuitemcheckbox', { name: 'Mutation', checked: true }),
    ).toBeTruthy();
    expect(screen.getByRole('menuitemcheckbox', { name: 'Query', checked: false })).toBeTruthy();
  });
});
