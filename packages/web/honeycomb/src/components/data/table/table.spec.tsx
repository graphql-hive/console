import { useState } from 'react';
import { fireEvent, render, screen } from '@testing-library/react';
import { operations, type OperationRow } from '../../../fixtures/operations';
import { Table, type TableColumn, type TableSort } from './table';

const columns: TableColumn<OperationRow>[] = [
  { key: 'name', header: 'Operation', sortable: true, value: row => row.name },
  { key: 'requests', header: 'Requests', sortable: true, value: row => row.requests },
];

function Operations() {
  const [sort, setSort] = useState<TableSort>();
  return (
    <Table
      label="Operations"
      columns={columns}
      rows={operations.slice(0, 2)}
      rowKey={row => row.hash + row.name}
      sort={sort}
      onSortChange={setSort}
    />
  );
}

describe('Table', () => {
  it('cycles aria-sort on the column whose heading button is pressed', () => {
    render(<Operations />);
    const sortOf = (name: string) =>
      screen.getByRole('columnheader', { name }).getAttribute('aria-sort');
    const press = () => fireEvent.click(screen.getByRole('button', { name: 'Requests' }));
    expect(sortOf('Requests')).toBe('none');

    press();
    expect(sortOf('Requests')).toBe('descending');

    press();
    expect(sortOf('Requests')).toBe('ascending');

    press();
    expect(sortOf('Requests')).toBe('descending');
    expect(sortOf('Operation')).toBe('none');
  });
});
