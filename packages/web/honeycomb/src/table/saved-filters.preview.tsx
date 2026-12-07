import { useState, type ReactElement } from 'react';
import { createPreview, type NavPath } from 'react-foundry';
import { Button } from '../button/button';
import { FilterRow } from '../filter-row/filter-row';
import { BlockStage, BlockStates } from '../fixtures/block-states';
import { filterRowLabels } from '../fixtures/labels';
import {
  savedFilterColumns,
  savedFilterRows,
  savedFilterRowsEdge,
  type SavedFilterRow,
} from '../fixtures/tables';
import { Text } from '../text/text';
import { Table } from './table';
import { blockPreviewStyles } from '../block/block.preview.css';
import { tablePreviewStyles } from './table.preview.css';

export const nav: NavPath = 'Blocks/SavedFilters';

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

type SavedFiltersProps = { rows?: SavedFilterRow[]; open?: string; loading?: boolean };

function SavedFilters({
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

export const Populated = createPreview(() => (
  <div className={blockPreviewStyles.page}>
    <BlockStage label="Saved filters" size="full" variant="open">
      <SavedFilters />
    </BlockStage>
  </div>
));

export const FilterOpen = createPreview(() => (
  <div className={blockPreviewStyles.page}>
    <BlockStage label="Saved filters" size="full" variant="open">
      <SavedFilters open="checkout" />
    </BlockStage>
  </div>
));

export const States = createPreview(() => (
  <BlockStates label="Saved filters" size="full" states={['error']}>
    <BlockStage label="Saved filters" size="full" variant="open">
      <SavedFilters loading />
    </BlockStage>
    <BlockStage label="Saved filters" size="full" variant="open">
      <SavedFilters rows={[]} />
    </BlockStage>
  </BlockStates>
));

export const EdgeContent = createPreview(() => (
  <div className={blockPreviewStyles.page}>
    <div className={blockPreviewStyles.stack}>
      <BlockStage label="Saved filters" size="full" variant="open">
        <SavedFilters rows={savedFilterRowsEdge} open="long" />
      </BlockStage>
      <BlockStage label="Saved filters" size="l" variant="open">
        <SavedFilters rows={savedFilterRowsEdge} />
      </BlockStage>
    </div>
  </div>
));
