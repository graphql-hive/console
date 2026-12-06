import { useMemo, useState } from 'react';
import { createPreview, defineControls, type NavPath } from 'react-foundry';
import { formatCount, manyOperations, operations, type OperationRow } from '../fixtures/operations';
import { Table, type TableColumn, type TableDensity, type TableSort } from './table';
import { foundationsStyles } from '../foundations/foundations.css';
import { tablePreviewStyles } from './table.preview.css';

export const nav: NavPath = 'Data/Table';

const statuses = {
  healthy: { tone: 'success', label: 'Healthy' },
  slow: { tone: 'warning', label: 'Slow' },
  failing: { tone: 'danger', label: 'Failing' },
  unused: { tone: 'neutral', label: 'Unused' },
} as const;

const columns: TableColumn<OperationRow>[] = [
  { key: 'hash', header: 'Hash', width: 48, tone: 'tertiary', value: row => row.hash },
  {
    key: 'name',
    header: 'Operation',
    width: 'minmax(8rem, 2fr)',
    sortable: true,
    value: row => row.name,
  },
  {
    key: 'kind',
    header: 'Kind',
    width: 112,
    font: 'interface',
    tone: 'secondary',
    value: row => row.kind,
  },
  {
    key: 'requests',
    header: 'Requests',
    width: 96,
    align: 'end',
    sortable: true,
    tone: row => (row.requests === 0 ? 'tertiary' : 'primary'),
    value: row => (row.requests === 0 ? '–' : formatCount(row.requests)),
  },
  {
    key: 'p95',
    header: 'p95',
    width: 80,
    align: 'end',
    sortable: true,
    value: row => `${row.p95} ms`,
  },
  {
    key: 'failureRate',
    header: 'Failures',
    width: 80,
    align: 'end',
    sortable: true,
    font: 'interface',
    tone: row => (row.failureRate > 2 ? 'danger' : row.failureRate === 0 ? 'tertiary' : 'primary'),
    value: row => `${row.failureRate.toFixed(1)}%`,
  },
  {
    key: 'status',
    header: 'Status',
    width: 112,
    kind: 'status',
    status: row => statuses[row.status],
  },
];

function Operations({
  rows,
  density,
  footer = false,
  height,
}: {
  rows: readonly OperationRow[];
  density?: TableDensity;
  footer?: boolean;
  height?: number;
}) {
  const [sort, setSort] = useState<TableSort>({ key: 'requests', direction: 'desc' });
  const [shown, setShown] = useState(8);

  const sorted = useMemo(() => {
    const key = sort.key as 'name' | 'requests' | 'p95' | 'failureRate';
    const sign = sort.direction === 'asc' ? 1 : -1;
    return [...rows].sort((a, b) => (a[key] < b[key] ? -sign : a[key] > b[key] ? sign : 0));
  }, [rows, sort]);

  const visible = footer ? sorted.slice(0, shown) : sorted;

  return (
    <Table
      label="Operations"
      columns={columns}
      rows={visible}
      rowKey={row => row.hash + row.name}
      density={density}
      sort={sort}
      onSortChange={setSort}
      empty={{
        message: 'No operations match these filters.',
        action: { label: 'Clear the filters', onClick: () => {} },
      }}
      footer={
        footer
          ? {
              text: `Showing ${visible.length} of ${rows.length}`,
              action:
                visible.length < rows.length
                  ? { label: 'Load more', onClick: () => setShown(shown + 4) }
                  : undefined,
            }
          : undefined
      }
      virtualized={height ? { height } : undefined}
    />
  );
}

export const Playground = createPreview({
  controls: defineControls({
    density: { type: 'select', options: ['compact', 'comfortable'], default: 'compact' },
    rows: { type: 'select', options: ['some', 'none'], default: 'some' },
    footer: { type: 'boolean', default: true },
  }),
  render: ({ density, rows, footer }) => (
    <div className={foundationsStyles.page}>
      <div className={tablePreviewStyles.frame}>
        <Operations rows={rows === 'some' ? operations : []} density={density} footer={footer} />
      </div>
    </div>
  ),
});

export const Comfortable = createPreview(() => (
  <div className={foundationsStyles.page}>
    <div className={tablePreviewStyles.frame}>
      <Operations rows={operations} density="comfortable" />
    </div>
  </div>
));

export const Empty = createPreview(() => (
  <div className={foundationsStyles.page}>
    <div className={tablePreviewStyles.frame}>
      <Operations rows={[]} />
    </div>
  </div>
));

export const Narrow = createPreview(() => (
  <div className={foundationsStyles.page}>
    <div className={tablePreviewStyles.narrow}>
      <Operations rows={operations} footer />
    </div>
  </div>
));

export const Virtualized = createPreview(() => (
  <div className={foundationsStyles.page}>
    <div className={tablePreviewStyles.frame}>
      <Operations rows={manyOperations} height={480} />
    </div>
  </div>
));
