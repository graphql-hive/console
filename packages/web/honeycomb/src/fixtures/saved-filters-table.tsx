import { useState, type ReactElement } from 'react';
import { Button, Text, type MenuLinkEntry } from '@graphql-hive/honeycomb-primitives';
import { Table, type TableProps } from '../components/data/table/table';
import { FilterRow } from '../components/filters/filter-row/filter-row';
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
function FilterEditor({
  onClose,
  onSave,
}: {
  onClose: () => void;
  onSave: () => void;
}): ReactElement {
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
        <Button size="sm" variant="primary" onClick={onSave}>
          Save changes
        </Button>
        <Button size="sm" variant="ghost" onClick={onClose}>
          Cancel
        </Button>
      </div>
    </div>
  );
}

type RowLink = (row: SavedFilterRow) => { href: string; render?: unknown };

// A router's link element fits any row that is a link.
const linkTo = ({ href, render }: ReturnType<RowLink>) => ({
  href,
  render: render as MenuLinkEntry['render'],
});

export type SavedFiltersProps = {
  rows?: SavedFilterRow[];
  open?: string;
  loading?: boolean;
  /** Someone who may not change shared filters: their rows don't open, rename or delete. */
  viewOnly?: boolean;
  /** Where View in Insights and Create alert go. */
  viewLink?: RowLink;
  alertLink?: RowLink;
  onRename?: (row: SavedFilterRow) => void;
  onDelete?: (row: SavedFilterRow) => void;
  /** Save changes was pressed in a row's editor. */
  onSave?: (row: SavedFilterRow) => void;
};

const nowhere: RowLink = () => ({ href: '#' });

/** The Saved filters table on fixture data: a row opens its editor, and its menu has the rest. */
export function useSavedFiltersTable({
  rows = savedFilterRows,
  open: openAtFirst,
  viewOnly = false,
  viewLink = nowhere,
  alertLink = nowhere,
  onRename = noop,
  onDelete = noop,
  onSave = noop,
}: Omit<SavedFiltersProps, 'loading'> = {}) {
  const [open, setOpen] = useState(openAtFirst);
  const locked = (row: SavedFilterRow) => viewOnly && row.visibility === 'shared';
  return {
    density: 'comfortable',
    columns: savedFilterColumns(row => [
      { type: 'link', label: 'View in Insights', ...linkTo(viewLink(row)) },
      { type: 'link', label: 'Create alert', ...linkTo(alertLink(row)) },
      { label: 'Rename', disabled: locked(row), onSelect: () => onRename(row) },
      { type: 'divider' },
      {
        label: 'Delete',
        tone: 'danger',
        disabled: locked(row) || row.usedBy !== undefined,
        subtitle: row.usedBy
          ? `Used by ${row.usedBy} rule. Take it off the alert first.`
          : undefined,
        onSelect: () => onDelete(row),
      },
    ]),
    rows,
    rowKey: row => row.id,
    onRowToggle: row => setOpen(row.id === open ? undefined : row.id),
    rowToggles: row => !locked(row),
    rowDetail: row =>
      row.id === open ? (
        <FilterEditor
          onClose={() => setOpen(undefined)}
          onSave={() => {
            setOpen(undefined);
            onSave(row);
          }}
        />
      ) : undefined,
    empty: { message: 'No saved filters yet. Save one from the filter row on Insights.' },
  } satisfies Partial<TableProps<SavedFilterRow>>;
}

/** Figma's Content / Saved filters on fixture data: the table, with the row menu opening the editor. */
export function SavedFilters({ loading = false, ...options }: SavedFiltersProps): ReactElement {
  const table = useSavedFiltersTable(options);
  return <Table {...table} label="Saved filters" loading={loading ? 4 : undefined} />;
}
