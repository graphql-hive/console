import { useState, type ReactElement } from 'react';
import { createPreview, defineControls, type NavPath } from 'react-foundry';
import { insightsOperations } from '../../../fixtures/insights';
import {
  clientOperationsBlockLabels,
  operationsBlockLabels,
  savedFiltersBlockLabels,
  showMore,
} from '../../../fixtures/labels';
import { useSavedFiltersTable } from '../../../fixtures/saved-filters-table';
import {
  clientOperations,
  fieldOperationColumns,
  operationColumns,
  operationKey,
  savedFilterRows,
} from '../../../fixtures/tables';
import type { BlockVariant } from '../block/block';
import { TableBlock, type TableBlockProps } from './table-block';
import { blockPreviewStyles } from '../block/block.preview.css';

export const nav: NavPath = 'Blocks/TableBlock';

type State = Pick<TableBlockProps<unknown>, 'state'>;

// Holds how many rows show and the card style, as the app would.
function Operations({ state }: State): ReactElement {
  const [shown, setShown] = useState(8);
  const [style, setStyle] = useState<BlockVariant>('tray');
  const total = insightsOperations.length;
  const more = Math.min(25, total - shown);
  return (
    <TableBlock
      state={state}
      density="comfortable"
      columns={operationColumns()}
      rows={insightsOperations.slice(0, shown)}
      rowKey={operationKey}
      rowHref={row => `#${operationKey(row)}`}
      tableFooter={{
        text: showMore.showing(shown, total),
        action:
          more > 0
            ? { label: showMore.more(more), onClick: () => setShown(shown + more) }
            : undefined,
      }}
      labels={operationsBlockLabels}
      variant={style}
      onVariantChange={setStyle}
      onRetry={() => {}}
      onEditFilter={() => {}}
    />
  );
}

function ClientOperations({ state }: State): ReactElement {
  const [style, setStyle] = useState<BlockVariant>('open');
  return (
    <TableBlock
      state={state}
      columns={fieldOperationColumns()}
      rows={clientOperations}
      rowKey={row => row.hash}
      rowHref={row => `#${row.hash}`}
      count={38}
      link={{ href: '#operations', children: 'All 38 operations' }}
      labels={clientOperationsBlockLabels}
      variant={style}
      onVariantChange={setStyle}
      onRetry={() => {}}
    />
  );
}

function SavedFilters({ state, open }: State & { open?: string }): ReactElement {
  const [style, setStyle] = useState<BlockVariant>('tray');
  const table = useSavedFiltersTable({ open });
  return (
    <TableBlock
      {...table}
      state={state}
      loadingRows={4}
      count={savedFilterRows.length}
      labels={savedFiltersBlockLabels}
      variant={style}
      onVariantChange={setStyle}
      onRetry={() => {}}
    />
  );
}

/** Figma's Block / Insights / Operations: rows that show more, and `none` for a filter with no match. */
export const Playground = createPreview({
  controls: defineControls({
    state: {
      type: 'radio',
      options: ['populated', 'loading', 'error', 'no-access', 'none'],
      default: 'populated',
    },
  }),
  render: values => (
    <div className={blockPreviewStyles.page}>
      <Operations state={values.state} />
    </div>
  ),
});

/** Figma's Block / Insights / Client operations: a count and a link to the whole list. */
export const WithCountAndLink = createPreview({
  controls: defineControls({
    state: {
      type: 'radio',
      options: ['populated', 'loading', 'error', 'no-access'],
      default: 'populated',
    },
  }),
  render: values => (
    <div className={blockPreviewStyles.page}>
      <div className={blockPreviewStyles.width.m}>
        <ClientOperations state={values.state} />
      </div>
    </div>
  ),
});

/** Figma's Block / Insights / Saved filters: loading keeps the headings, and a row opens its editor. */
export const RowDetail = createPreview({
  controls: defineControls({
    state: {
      type: 'radio',
      options: ['populated', 'loading', 'error', 'no-access'],
      default: 'populated',
    },
    open: { type: 'boolean', default: false },
  }),
  render: values => (
    <div className={blockPreviewStyles.page}>
      <SavedFilters
        key={String(values.open)}
        state={values.state}
        open={values.open ? 'checkout' : undefined}
      />
    </div>
  ),
});

// Holds what is typed, as the app would.
function Searchable(): ReactElement {
  const [query, setQuery] = useState('');
  const rows = insightsOperations
    .filter(row => operationKey(row).toLowerCase().includes(query.trim().toLowerCase()))
    .slice(0, 8);
  return (
    <TableBlock
      density="comfortable"
      search={{
        value: query,
        onValueChange: setQuery,
        label: 'Find an operation',
        placeholder: 'Find an operation',
        clearLabel: 'Clear',
      }}
      columns={operationColumns()}
      rows={rows}
      rowKey={operationKey}
      empty={{ message: 'No operation has that in its name or hash.' }}
      labels={operationsBlockLabels}
    />
  );
}

/** A whole list on a page: a field over the table narrows the rows by name. */
export const WithSearch = createPreview({
  render: () => (
    <div className={blockPreviewStyles.page}>
      <Searchable />
    </div>
  ),
});
