import { useState, type ReactElement } from 'react';
import { Table } from '../components/data/table/table';
import { FilterRow } from '../components/filters/filter-row/filter-row';
import { Button } from '../components/primitives/button/button';
import { Text } from '../components/primitives/text/text';
import { filterRowLabels } from './labels';
import { savedFilterColumns, savedFilterRows, type SavedFilterRow } from './tables';
import { tablePreviewStyles } from '../components/data/table/table.preview.css';

const noop = () => undefined;

const panel = (name: string) => ({
  content: (
    <div className={tablePreviewStyles.panel}>
      <Text variant="body-dense" tone="secondary">
        {name} goes here.
      </Text>
    </div>
  ),
});

// What the app puts under an open row: the filter's chips, then Save changes and Cancel.
function FilterEditor({ onClose }: { onClose: () => void }): ReactElement {
  const [operations, setOperations] = useState(true);
  return (
    <div className={tablePreviewStyles.editor}>
      <FilterRow
        labels={filterRowLabels}
        menu={panel('The FilterMenu')}
        filters={[
          {
            id: 'date',
            name: 'Date range',
            icon: 'calendar-blank',
            value: 'Last 7 days',
            panel: panel('The DateRangeMenu'),
          },
          ...(operations
            ? [
                {
                  id: 'operation',
                  name: 'Operation',
                  value: '3 operations',
                  panel: panel('A FilterPanel'),
                  onRemove: () => setOperations(false),
                },
              ]
            : []),
        ]}
      />
      <div className={tablePreviewStyles.editorActions}>
        <Button size="sm" variant="primary" onClick={onClose}>
          Save changes
        </Button>
        <Button size="sm" variant="ghost" onClick={onClose}>
          Cancel
        </Button>
      </div>
    </div>
  );
}

export type SavedFiltersProps = { rows?: SavedFilterRow[]; open?: string; loading?: boolean };

/** Figma's Content / Saved filters on fixture data: the table, with the row menu opening the editor. */
export function SavedFilters({
  rows = savedFilterRows,
  open: openAtFirst,
  loading = false,
}: SavedFiltersProps): ReactElement {
  const [open, setOpen] = useState(openAtFirst);
  return (
    <Table
      label="Saved filters"
      density="comfortable"
      columns={savedFilterColumns(row => [
        { label: 'Edit filter', icon: 'funnel-simple', onSelect: () => setOpen(row.id) },
        { label: 'Rename', icon: 'pencil-simple', onSelect: noop },
        {
          label: row.visibility === 'shared' ? 'Make private' : 'Share',
          icon: row.visibility === 'shared' ? 'eye-slash' : 'users',
          onSelect: noop,
        },
        { type: 'divider' },
        { label: 'Delete', tone: 'danger', onSelect: noop },
      ])}
      rows={rows}
      rowKey={row => row.id}
      rowHref={row => `#/acme/storefront-api/production/insights?filter=${row.id}`}
      rowDetail={row =>
        row.id === open ? <FilterEditor onClose={() => setOpen(undefined)} /> : undefined
      }
      loading={loading ? 4 : undefined}
      empty={{ message: 'No saved filters yet. Save one from the filter row on Insights.' }}
    />
  );
}
