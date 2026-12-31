import { useState } from 'react';
import { fireEvent, render, screen } from '@testing-library/react';
import { insightsFilters } from '../../../fixtures/filters';
import { filterRowLabels } from '../../../fixtures/labels';
import { FilterRow } from './filter-row';

function Row() {
  const [removed, setRemoved] = useState<string[]>([]);
  return (
    <FilterRow
      labels={filterRowLabels}
      filters={insightsFilters
        .filter(chip => !removed.includes(chip.id))
        .map(chip => ({ ...chip, onRemove: () => setRemoved([...removed, chip.id]) }))}
    />
  );
}

describe('FilterRow', () => {
  it('keeps the focus in the row when the chip that had it is removed', () => {
    render(<Row />);
    const row = screen.getByRole('group', { name: filterRowLabels.row });
    const remove = screen.getByRole('button', { name: filterRowLabels.remove('Field') });
    remove.focus();

    fireEvent.click(remove);

    expect(screen.queryByRole('group', { name: 'Field' })).toBeNull();
    expect(document.activeElement).not.toBe(document.body);
    expect(row.contains(document.activeElement)).toBe(true);
  });
});
