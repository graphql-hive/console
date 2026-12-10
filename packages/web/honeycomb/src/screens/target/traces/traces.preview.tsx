import { useState, type ReactElement } from 'react';
import { createPreview, defineControls, type NavPath } from 'react-foundry';
import { CodeBlock } from '@graphql-hive/honeycomb-primitives';
import { DataBlock } from '../../../components/blocks/block/data-block';
import { TableBlock } from '../../../components/blocks/table-block/table-block';
import type { TableColumn } from '../../../components/data/table/table';
import { TimeSeries } from '../../../components/data/time-series/time-series';
import { FilterMenu } from '../../../components/filters/filter-menu/filter-menu';
import { FilterPanel } from '../../../components/filters/filter-panel/filter-panel';
import { FilterRow, type FilterChipProps } from '../../../components/filters/filter-row/filter-row';
import { ControlsRow } from '../../../components/layouts/controls-row/controls-row';
import { EmptyState } from '../../../components/layouts/empty-state/empty-state';
import { PageHead } from '../../../components/layouts/page-head/page-head';
import { PageWide } from '../../../components/layouts/page/page';
import {
  clearLabel,
  dataBlockLabels,
  filterRowLabels,
  tableBlockLabels,
} from '../../../fixtures/labels';
import {
  noTracesFilters,
  traceDuration,
  traceRows,
  tracesChart,
  tracesDurationLabel,
  tracesDurationMax,
  tracesFiltered,
  tracesListFilters,
  tracesMatching,
  tracesOptions,
  tracesText,
  tracesTextFilters,
  type TraceRow,
  type TracesFilters,
  type TracesListFilter,
  type TracesTextFilter,
} from '../../../fixtures/traces';
import { useDateChip } from '../../date-chip';
import { FixtureShell, type FixtureLink } from '../../fixture-shell';

export const nav: NavPath = 'Screens/Target/Traces/Traces';

const states = [
  'default',
  'nothing matches',
  'no traces yet',
  'tracing off',
  'loading',
  'couldn’t load',
] as const;

type Props = {
  state: (typeof states)[number];
  /** The filters. With `onFiltersChange` the host holds them, as a router does in the address. */
  filters?: TracesFilters;
  onFiltersChange?: (filters: TracesFilters) => void;
  /** Where a row goes, by its trace's ID. */
  traceLink?: (id: string) => FixtureLink;
  /** Create an access token, on a target that has sent no traces. */
  onCreateToken?: () => void;
  supportLink?: FixtureLink;
};

const text = tracesText;
const shell = { scope: 'target', startOn: { section: 'Traces' } } as const;
const step = 50;

const columns: TableColumn<TraceRow>[] = [
  {
    key: 'trace',
    header: text.columns.trace,
    width: 88,
    font: 'code',
    tone: 'tertiary',
    value: row => row.id.slice(0, 8),
  },
  {
    key: 'result',
    header: text.columns.result,
    kind: 'status',
    width: 88,
    status: row =>
      row.ok ? { tone: 'success', label: text.ok } : { tone: 'danger', label: text.error },
  },
  {
    key: 'operation',
    header: text.columns.operation,
    kind: 'operation',
    width: 'minmax(10rem, 1fr)',
    operation: row => ({
      hash: text.typeLetters[row.type],
      name: row.operation || text.noName,
    }),
  },
  {
    key: 'client',
    header: text.columns.client,
    width: 132,
    font: 'interface',
    tone: 'secondary',
    value: row => row.client,
  },
  {
    key: 'subgraphs',
    header: text.columns.subgraphs,
    kind: 'labels',
    width: 176,
    max: 1,
    labels: row => row.subgraphs.map(label => ({ label, icon: 'package' as const })),
  },
  {
    key: 'http',
    header: text.columns.http,
    width: 88,
    font: 'code',
    tone: 'secondary',
    value: row => `${row.method} ${row.status}`,
  },
  {
    key: 'duration',
    header: text.columns.duration,
    align: 'end',
    width: 96,
    font: 'code',
    value: row => traceDuration(row.duration),
  },
  {
    key: 'when',
    header: text.columns.when,
    align: 'end',
    width: 128,
    font: 'code',
    tone: 'secondary',
    sortable: true,
    value: row => row.when,
  },
];

// Figma's nothing-matches frame: two clients, and no trace of theirs took 20 seconds.
const nothingMatches: TracesFilters = { ...noTracesFilters, client: ['ios', 'web'], min: 20_000 };

export function Traces({
  state,
  filters: given,
  onFiltersChange,
  traceLink,
  onCreateToken,
  supportLink,
}: Props): ReactElement {
  const [own, setOwn] = useState(state === 'nothing matches' ? nothingMatches : noTracesFilters);
  const filters = onFiltersChange ? (given ?? noTracesFilters) : own;
  const change = onFiltersChange ?? setOwn;
  const [menuOpen, setMenuOpen] = useState(false);
  const [shown, setShown] = useState(step);
  const [retried, setRetried] = useState(false);
  const [copied, setCopied] = useState(false);
  const set = (next: Partial<TracesFilters>) => {
    change({ ...filters, ...next });
    setShown(step);
  };
  const dateChip = useDateChip(filters.range, range => set({ range }));

  if (state === 'tracing off') {
    return (
      <FixtureShell {...shell}>
        {({ toolbar }) => (
          <PageWide
            toolbar={toolbar}
            head={
              <PageHead
                title={text.off.title}
                lede={text.off.lede}
                docsLink={{ href: '#', children: text.off.support, ...supportLink }}
              />
            }
          >
            {null}
          </PageWide>
        )}
      </FixtureShell>
    );
  }
  if (state === 'no traces yet') {
    const config = text.empty.config.join('\n');
    return (
      <FixtureShell {...shell}>
        {({ toolbar }) => (
          <PageWide toolbar={toolbar}>
            <EmptyState
              size="page"
              title={text.empty.title}
              action={{ label: text.empty.action, onClick: onCreateToken ?? (() => undefined) }}
              docsLink={{ label: text.empty.docs, href: '#' }}
              setUpWidth="wide"
              setUp={
                <CodeBlock
                  fileName={text.empty.fileName}
                  lines={text.empty.config}
                  copy={{
                    label: copied ? text.empty.copied : text.empty.copy,
                    onClick: () => {
                      void navigator.clipboard?.writeText(config);
                      setCopied(true);
                      setTimeout(() => setCopied(false), 1500);
                    },
                  }}
                />
              }
            >
              {text.empty.text}
            </EmptyState>
          </PageWide>
        )}
      </FixtureShell>
    );
  }

  const loading = state === 'loading';
  const failed = state === 'couldn’t load' && !retried;
  const filtered = tracesFiltered(filters);
  const rows = tracesMatching(filters);
  const at = loading ? 'loading' : failed ? 'error' : 'populated';

  const listPanel = (key: TracesListFilter) => (
    <FilterPanel
      kind="items"
      label={text.filters[key]}
      options={tracesOptions(key)}
      empty={text.nothingListed}
      value={filters[key]}
      onValueChange={value => set({ [key]: value })}
    />
  );
  const textPanel = (key: TracesTextFilter) => (
    <FilterPanel
      kind="text"
      label={text.filters[key]}
      placeholder={text.filters[key]}
      clearLabel={clearLabel}
      value={filters[key]}
      onValueChange={value => set({ [key]: value })}
    />
  );
  const durationPanel = (
    <FilterPanel
      kind="range"
      min={0}
      max={tracesDurationMax}
      step={100}
      value={[filters.min ?? 0, filters.max ?? tracesDurationMax]}
      onValueChange={([min, max]) =>
        set({
          min: min <= 0 ? undefined : min,
          max: max >= tracesDurationMax ? undefined : max,
        })
      }
      labels={text.durationLabels}
    />
  );
  const idsPanel = (
    <FilterPanel
      kind="list"
      label={text.filters.ids}
      placeholder={text.idsPlaceholder}
      clearLabel={clearLabel}
      value={filters.ids}
      onValueChange={ids => set({ ids })}
      labels={{ clearAll: text.clearAll, remove: text.removeId }}
    />
  );

  const listChip = (key: TracesListFilter): FilterChipProps[] => {
    const picked = filters[key];
    const options = tracesOptions(key);
    return picked.length === 0
      ? []
      : [
          {
            id: key,
            name: text.filters[key],
            value:
              picked.length === 1
                ? (options.find(option => option.value === picked[0])?.label ?? picked[0]!)
                : `${picked.length} ${text.many[key]}`,
            onRemove: () => set({ [key]: [] }),
            panel: { content: listPanel(key) },
          },
        ];
  };
  const textChip = (key: TracesTextFilter): FilterChipProps[] =>
    filters[key] === ''
      ? []
      : [
          {
            id: key,
            name: text.filters[key],
            value: filters[key],
            onRemove: () => set({ [key]: '' }),
            panel: { content: textPanel(key) },
          },
        ];
  const durationChip: FilterChipProps[] =
    filters.min === undefined && filters.max === undefined
      ? []
      : [
          {
            id: 'duration',
            name: text.filters.duration,
            value: tracesDurationLabel(filters.min, filters.max),
            onRemove: () => set({ min: undefined, max: undefined }),
            panel: { content: durationPanel },
          },
        ];
  const idsChip: FilterChipProps[] =
    filters.ids.length === 0
      ? []
      : [
          {
            id: 'ids',
            name: text.filters.ids,
            value:
              filters.ids.length === 1
                ? filters.ids[0]!.slice(0, 8)
                : text.manyIds(filters.ids.length),
            onRemove: () => set({ ids: [] }),
            panel: { content: idsPanel },
          },
        ];

  const item = (id: keyof typeof text.filters, panel: ReactElement) => ({
    id,
    label: text.filters[id],
    panel,
  });

  return (
    <FixtureShell {...shell}>
      {({ toolbar }) => (
        <PageWide
          toolbar={toolbar}
          head={
            failed ? (
              <PageHead titleKind="name" title={text.name} lede={text.couldntLoad} />
            ) : (
              <PageHead
                title={
                  filtered && rows.length === 0 && !loading ? text.nothingMatchesHead : text.head
                }
                lede={text.lede}
                docsLink={{ href: '#', children: text.docs }}
                loading={loading}
              />
            )
          }
          bar={
            <ControlsRow
              leading={
                <FilterRow
                  labels={filterRowLabels}
                  menu={{
                    kind: 'menu',
                    open: menuOpen,
                    onOpenChange: setMenuOpen,
                    content: (
                      <FilterMenu
                        label={filterRowLabels.row}
                        items={[
                          item('operation', listPanel('operation')),
                          item('client', listPanel('client')),
                          item('subgraph', listPanel('subgraph')),
                          item('status', listPanel('status')),
                          item('duration', durationPanel),
                          item('type', listPanel('type')),
                          item('errorCode', listPanel('errorCode')),
                          item('ids', idsPanel),
                          item('httpStatus', listPanel('httpStatus')),
                          item('httpMethod', listPanel('httpMethod')),
                          item('host', textPanel('host')),
                          item('route', textPanel('route')),
                          item('url', textPanel('url')),
                        ]}
                      />
                    ),
                  }}
                  filters={[
                    dateChip,
                    ...tracesListFilters.slice(0, 4).flatMap(listChip),
                    ...durationChip,
                    ...tracesListFilters.slice(4, 6).flatMap(listChip),
                    ...idsChip,
                    ...tracesListFilters.slice(6).flatMap(listChip),
                    ...tracesTextFilters.flatMap(textChip),
                  ]}
                />
              }
            />
          }
        >
          <DataBlock
            variant="open"
            label={text.chart}
            meta={text.chartMeta}
            state={at}
            labels={dataBlockLabels(text.chart)}
            skeleton="chart"
            onRetry={() => setRetried(true)}
          >
            <TimeSeries {...tracesChart(filtered ? rows.length / traceRows.length : undefined)} />
          </DataBlock>
          <TableBlock
            variant="panel"
            state={at}
            loadingRows={10}
            density="comfortable"
            columns={columns}
            sort={{ key: 'when', direction: 'desc' }}
            rows={rows.slice(0, shown)}
            rowKey={row => row.id}
            rowHref={row => traceLink?.(row.id).href ?? '#'}
            rowRender={row => traceLink?.(row.id).render}
            empty={{
              message: text.nothingMatches,
              action: {
                label: text.clear,
                onClick: () => change({ ...noTracesFilters, range: filters.range }),
              },
            }}
            tableFooter={
              loading || rows.length === 0
                ? undefined
                : {
                    text: rows.length > shown ? text.showing(shown) : text.showingAll(rows.length),
                    action:
                      rows.length > shown
                        ? { label: text.loadMore, onClick: () => setShown(shown + step) }
                        : undefined,
                  }
            }
            labels={tableBlockLabels(text.block)}
            onRetry={() => setRetried(true)}
          />
        </PageWide>
      )}
    </FixtureShell>
  );
}

/**
 * Figma's Screen / Traces, on Page / Wide: the traces a target's gateway sent. The chart counts
 * them in each four hours, the ones with errors on top, and the table lists the latest. The
 * Filter menu narrows both, and a row opens its trace.
 */
export const TracesScreen = createPreview({
  layout: 'fullscreen',
  controls: defineControls({
    state: { type: 'select', options: states, default: 'default' },
  }),
  render: values => <Traces key={values.state} {...values} />,
});
