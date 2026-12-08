import { useState, type ReactElement } from 'react';
import { BarsBlock } from '../../../components/blocks/bars-block/bars-block';
import type { BlockVariant } from '../../../components/blocks/block/block';
import {
  LatencyBlock as LibraryLatencyBlock,
  type LatencyView,
} from '../../../components/blocks/insights/latency-block';
import { OperationBlock as LibraryOperationBlock } from '../../../components/blocks/insights/operation-block';
import {
  RequestsBlock as LibraryRequestsBlock,
  type RequestsUnit,
  type RequestsView,
} from '../../../components/blocks/insights/requests-block';
import { StatsBlock } from '../../../components/blocks/insights/stats-block';
import type { StatGroupEntry } from '../../../components/blocks/stat-group/stat-group';
import { TableBlock } from '../../../components/blocks/table-block/table-block';
import type { TableSort } from '../../../components/data/table/table';
import {
  clientShares,
  clientVersionShares,
  insightsOperations,
  latencyStats,
  operationBodies,
  trafficStats,
  versionShares,
  type InsightsOperation,
} from '../../../fixtures/insights';
import { latencyChart, requestsChart } from '../../../fixtures/insights-charts';
import {
  clientOperationsBlockLabels,
  clientsBlockLabels,
  clientsGrouping,
  latencyBlockLabels,
  operationBlockLabels,
  operationsBlockLabels,
  requestsBlockLabels,
  savedFiltersBlockLabels,
  showMore,
  statsBlockLabels,
  versionsBlockLabels,
} from '../../../fixtures/labels';
import { useSavedFiltersTable } from '../../../fixtures/saved-filters-table';
import { statGroups, statsNoData } from '../../../fixtures/stats';
import {
  clientOperations,
  fieldOperationColumns,
  operationColumns,
  operationKey,
  savedFilterRows,
} from '../../../fixtures/tables';

/** `empty` is a range or a filter with nothing in it. */
export type InsightsBlockState = 'populated' | 'loading' | 'error' | 'empty';

export type InsightsBlockOptions = { state?: InsightsBlockState };

const noop = () => undefined;

type StatsProps = InsightsBlockOptions & {
  label: string;
  items: readonly StatGroupEntry[];
  /** The stats of a range with no requests in it. */
  none?: readonly StatGroupEntry[];
};

function Stats({ label, items, none = items, state = 'populated' }: StatsProps): ReactElement {
  const [style, setStyle] = useState<BlockVariant>('tray');
  return (
    <StatsBlock
      state={state === 'empty' ? 'populated' : state}
      items={state === 'empty' ? none : items}
      labels={statsBlockLabels(label)}
      variant={style}
      onVariantChange={setStyle}
      onRetry={noop}
    />
  );
}

/** Figma's Block / Insights / Traffic. */
export function TrafficBlock(options: InsightsBlockOptions): ReactElement {
  return <Stats {...options} label="Traffic" items={trafficStats} none={statsNoData} />;
}

/** Figma's Block / Insights / Latency & errors. */
export function LatencyStatsBlock(options: InsightsBlockOptions): ReactElement {
  return (
    <Stats
      {...options}
      label="Latency & errors"
      items={latencyStats}
      none={latencyStats.map(({ label }) => ({ label, value: '–', change: 'no requests' }))}
    />
  );
}

/** Figma's Block / Insights / This client, on a client's page. */
export function ThisClientBlock(options: InsightsBlockOptions): ReactElement {
  return <Stats {...options} label="This client" items={statGroups.client!} />;
}

/** Figma's Block / Insights / Saved filters summary. */
export function SavedFiltersSummaryBlock(options: InsightsBlockOptions): ReactElement {
  return <Stats {...options} label="On this target" items={statGroups['saved-filters']!} />;
}

/**
 * Figma's Block / Insights / Requests over time. With `label="Activity"` it is the same block on a
 * client's page.
 */
export function RequestsBlock({
  label = 'Requests over time',
  state = 'populated',
}: InsightsBlockOptions & { label?: string }): ReactElement {
  const [unit, setUnit] = useState<RequestsUnit>('requests');
  const [view, setView] = useState<RequestsView>('line');
  const [style, setStyle] = useState<BlockVariant>('panel');
  return (
    <LibraryRequestsBlock
      state={state === 'empty' ? 'no-data' : state}
      unit={unit}
      onUnitChange={setUnit}
      view={view}
      onViewChange={setView}
      chart={requestsChart({ unit, view })}
      labels={requestsBlockLabels(label)}
      variant={style}
      onVariantChange={setStyle}
      onRetry={noop}
      onEditFilter={noop}
    />
  );
}

/** Figma's Block / Insights / Latency over time. `traces` off is its no-traces heatmap. */
export function LatencyBlock({
  state = 'populated',
  traces = true,
}: InsightsBlockOptions & { traces?: boolean }): ReactElement {
  const [view, setView] = useState<LatencyView>(traces ? 'line' : 'heatmap');
  const [style, setStyle] = useState<BlockVariant>('open');
  return (
    <LibraryLatencyBlock
      state={state === 'empty' ? 'no-data' : state}
      view={view}
      onViewChange={setView}
      chart={latencyChart({ view, traces })}
      labels={latencyBlockLabels()}
      variant={style}
      onVariantChange={setStyle}
      onRetry={noop}
      onEditFilter={noop}
    />
  );
}

/** Figma's Block / Insights / Clients. */
export function ClientsBlock({ state = 'populated' }: InsightsBlockOptions): ReactElement {
  const [view, setView] = useState('clients');
  const [style, setStyle] = useState<BlockVariant>('open');
  return (
    <BarsBlock
      state={state}
      items={view === 'versions' ? clientVersionShares : clientShares}
      grouping={{
        'aria-label': clientsGrouping.label,
        value: view,
        onValueChange: setView,
        options: clientsGrouping.options,
      }}
      link={{
        href: '#/acme/storefront-api/production/insights/clients',
        children: 'All 21 clients',
      }}
      labels={clientsBlockLabels}
      variant={style}
      onVariantChange={setStyle}
      onRetry={noop}
    />
  );
}

/** Figma's Block / Insights / Versions, on a client's page. */
export function VersionsBlock({ state = 'populated' }: InsightsBlockOptions): ReactElement {
  const [style, setStyle] = useState<BlockVariant>('open');
  return (
    <BarsBlock
      state={state === 'empty' ? 'populated' : state}
      items={versionShares}
      count={6}
      labels={versionsBlockLabels}
      variant={style}
      onVariantChange={setStyle}
      onRetry={noop}
    />
  );
}

const sorted = (sort: TableSort): InsightsOperation[] => {
  const key = sort.key as keyof InsightsOperation;
  const way = sort.direction === 'asc' ? 1 : -1;
  return [...insightsOperations].sort((a, b) => {
    const left = a[key];
    const right = b[key];
    return (
      way *
      (typeof left === 'number' && typeof right === 'number'
        ? left - right
        : String(left).localeCompare(String(right)))
    );
  });
};

/** Figma's Block / Insights / Operations. */
export function OperationsBlock({ state = 'populated' }: InsightsBlockOptions): ReactElement {
  const [sort, setSort] = useState<TableSort>({ key: 'requests', direction: 'desc' });
  const [shown, setShown] = useState(8);
  const [style, setStyle] = useState<BlockVariant>('tray');
  const total = insightsOperations.length;
  const more = Math.min(25, total - shown);

  return (
    <TableBlock
      state={state === 'empty' ? 'none' : state}
      density="comfortable"
      columns={operationColumns()}
      rows={sorted(sort).slice(0, shown)}
      rowKey={operationKey}
      rowHref={row => `#${operationKey(row)}`}
      sort={sort}
      onSortChange={setSort}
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
      onRetry={noop}
      onEditFilter={noop}
    />
  );
}

/** Figma's Block / Insights / Client operations, on a client's page. */
export function ClientOperationsBlock({ state = 'populated' }: InsightsBlockOptions): ReactElement {
  const [style, setStyle] = useState<BlockVariant>('open');
  return (
    <TableBlock
      state={state === 'empty' ? 'populated' : state}
      columns={fieldOperationColumns()}
      rows={clientOperations}
      rowKey={row => row.hash}
      rowHref={row => `#${row.hash}`}
      count={38}
      link={{
        href: '#/acme/storefront-api/production/insights/clients/hive-app/operations',
        children: 'All 38 operations',
      }}
      labels={clientOperationsBlockLabels}
      variant={style}
      onVariantChange={setStyle}
      onRetry={noop}
    />
  );
}

export type OperationKind = keyof typeof operationBodies;

/** Figma's Block / Insights / Operation. */
export function OperationBlock({
  kind = 'query',
  state = 'populated',
}: InsightsBlockOptions & { kind?: OperationKind }): ReactElement {
  const [style, setStyle] = useState<BlockVariant>('tray');
  const body = operationBodies[kind];
  return (
    <LibraryOperationBlock
      state={state === 'empty' ? 'populated' : state}
      body={body}
      meta={`${kind} · ${body.split('\n').length} lines`}
      labels={operationBlockLabels()}
      variant={style}
      onVariantChange={setStyle}
      onRetry={noop}
    />
  );
}

/** Figma's Block / Insights / Saved filters. */
export function SavedFiltersBlock({
  state = 'populated',
  open,
}: InsightsBlockOptions & { open?: string }): ReactElement {
  const [style, setStyle] = useState<BlockVariant>('tray');
  const table = useSavedFiltersTable({ open });
  return (
    <TableBlock
      {...table}
      state={state === 'empty' ? 'populated' : state}
      loadingRows={4}
      count={savedFilterRows.length}
      labels={savedFiltersBlockLabels}
      variant={style}
      onVariantChange={setStyle}
      onRetry={noop}
    />
  );
}
