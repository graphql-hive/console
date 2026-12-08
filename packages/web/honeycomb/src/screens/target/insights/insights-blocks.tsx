import { useState, type ReactElement, type ReactNode } from 'react';
import { SegmentedControl } from '@graphql-hive/honeycomb-primitives';
import { BlockMessage } from '../../../components/blocks/block-message/block-message';
import { Block, type BlockProps } from '../../../components/blocks/block/block';
import { StatGroup, type StatGroupEntry } from '../../../components/blocks/stat-group/stat-group';
import { Bars } from '../../../components/data/bars/bars';
import { Table, type TableSort } from '../../../components/data/table/table';
import { TimeSeries } from '../../../components/data/time-series/time-series';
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
import {
  latencyChart,
  requestsChart,
  type LatencyChartOptions,
} from '../../../fixtures/insights-charts';
import { blockLabels, cardStyleOptions } from '../../../fixtures/labels';
import { SavedFilters } from '../../../fixtures/saved-filters-table';
import { statGroups, statsNoData } from '../../../fixtures/stats';
import {
  clientOperations,
  fieldOperationColumns,
  operationColumns,
  operationKey,
  savedFilterRows,
} from '../../../fixtures/tables';
import { insightsStyles } from './insights.css';

/** `empty` is a range or a filter with nothing in it. */
export type InsightsBlockState = 'populated' | 'loading' | 'error' | 'empty';

export type InsightsBlockOptions = { state?: InsightsBlockState };

type InsightsBlockProps = Pick<
  BlockProps,
  'label' | 'count' | 'meta' | 'control' | 'description' | 'footer' | 'skeleton' | 'children'
> &
  InsightsBlockOptions & {
    /** The card style the block starts in. The pencil in its head changes it. */
    variant: NonNullable<BlockProps['variant']>;
    /** What `empty` says in place of the content. Without it, `empty` shows the content. */
    empty?: ReactNode;
  };

const noFilterMatch = (
  <BlockMessage
    kind="empty"
    icon={false}
    action={{ label: 'Edit filter and range', onClick: () => undefined }}
  >
    No operations matched this filter in the last 7 days.
  </BlockMessage>
);

// A block of an Insights page, with the Card style menu behind its pencil.
function InsightsBlock({
  variant,
  state = 'populated',
  empty,
  footer,
  children,
  ...block
}: InsightsBlockProps): ReactElement {
  const [style, setStyle] = useState<string>(variant);
  const replaced = state === 'error' || (state === 'empty' && empty !== undefined);
  return (
    <Block
      {...block}
      variant={style as BlockProps['variant']}
      loading={state === 'loading'}
      footer={replaced ? undefined : footer}
      menu={{
        quiet: true,
        label: blockLabels.edit(block.label),
        items: [
          {
            type: 'radio',
            label: blockLabels.cardStyle,
            value: style,
            onValueChange: setStyle,
            options: cardStyleOptions,
          },
        ],
      }}
    >
      {state === 'error' ? (
        <BlockMessage kind="error" action={{ label: 'Retry', onClick: () => undefined }}>
          Couldn’t load this block.
        </BlockMessage>
      ) : state === 'empty' && empty !== undefined ? (
        empty
      ) : (
        children
      )}
    </Block>
  );
}

type StatsProps = InsightsBlockOptions & {
  label: string;
  items: readonly StatGroupEntry[];
  /** The stats of a range with no requests in it. */
  none?: readonly StatGroupEntry[];
};

function Stats({ label, items, none = items, state }: StatsProps): ReactElement {
  return (
    <InsightsBlock variant="tray" label={label} state={state} skeleton="stat">
      <StatGroup items={state === 'empty' ? none : items} />
    </InsightsBlock>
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
  state,
}: InsightsBlockOptions & { label?: string }): ReactElement {
  const [unit, setUnit] = useState('requests');
  const [view, setView] = useState('line');
  return (
    <InsightsBlock
      variant="panel"
      label={label}
      state={state}
      skeleton="chart"
      empty={noFilterMatch}
      control={
        <div className={insightsStyles.controls}>
          <SegmentedControl
            aria-label="Count"
            size="sm"
            value={unit}
            onValueChange={setUnit}
            options={[
              { value: 'requests', label: 'Requests' },
              { value: 'minute', label: 'Per minute' },
            ]}
          />
          <SegmentedControl
            aria-label="Chart"
            size="sm"
            value={view}
            onValueChange={setView}
            options={[
              { value: 'line', label: 'Line' },
              { value: 'bars', label: 'Bars' },
            ]}
          />
        </div>
      }
    >
      <TimeSeries
        {...requestsChart({ unit: unit as 'requests' | 'minute', view: view as 'line' | 'bars' })}
      />
    </InsightsBlock>
  );
}

type LatencyView = NonNullable<LatencyChartOptions['view']>;

const latencyDescriptions: Record<LatencyView, string> = {
  line: 'How long operations took, by percentile. p99 is the slowest 1 in 100 requests, where users notice first.',
  histogram:
    'How many requests fell in each latency range, across every operation shown. Most finish in under half a second; the tail on the right is what p95 and p99 measure.',
  heatmap:
    'When requests were slow, across every operation shown. Each cell is six hours by a latency range; a lit cell high above the usual band is a rogue request or burst.',
};

/** Figma's Block / Insights / Latency over time. `traces` off is its no-traces heatmap. */
export function LatencyBlock({
  state,
  traces = true,
}: InsightsBlockOptions & { traces?: boolean }): ReactElement {
  const [view, setView] = useState<string>(traces ? 'line' : 'heatmap');
  return (
    <InsightsBlock
      variant="open"
      label="Latency"
      state={state}
      skeleton="chart"
      empty={noFilterMatch}
      description={latencyDescriptions[view as LatencyView]}
      control={
        <SegmentedControl
          aria-label="Chart"
          size="sm"
          value={view}
          onValueChange={setView}
          options={[
            { value: 'line', label: 'Line' },
            { value: 'histogram', label: 'Histogram' },
            { value: 'heatmap', label: 'Heatmap' },
          ]}
        />
      }
    >
      <TimeSeries {...latencyChart({ view: view as LatencyView, traces })} height="fill" />
    </InsightsBlock>
  );
}

/** Figma's Block / Insights / Clients. */
export function ClientsBlock({ state }: InsightsBlockOptions): ReactElement {
  const [view, setView] = useState('clients');
  return (
    <InsightsBlock
      variant="open"
      label="Clients"
      state={state}
      description="Share of requests by client name. Send a name and version with each request to tell them apart."
      empty={
        <BlockMessage kind="empty" icon={false}>
          No clients reported operations in the last 7 days.
        </BlockMessage>
      }
      footer={{
        href: '#/acme/storefront-api/production/insights/clients',
        children: 'All 21 clients',
      }}
      control={
        <SegmentedControl
          aria-label="Group by"
          size="sm"
          value={view}
          onValueChange={setView}
          options={[
            { value: 'clients', label: 'Clients' },
            { value: 'versions', label: 'Versions' },
          ]}
        />
      }
    >
      <Bars items={view === 'versions' ? clientVersionShares : clientShares} />
    </InsightsBlock>
  );
}

/** Figma's Block / Insights / Versions, on a client's page. */
export function VersionsBlock({ state }: InsightsBlockOptions): ReactElement {
  return (
    <InsightsBlock
      variant="open"
      label="Versions"
      count={6}
      state={state}
      description="Share of this client’s requests by version. Old versions still calling are the ones a breaking change would hit."
    >
      <Bars items={versionShares} />
    </InsightsBlock>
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
export function OperationsBlock({ state }: InsightsBlockOptions): ReactElement {
  const [sort, setSort] = useState<TableSort>({ key: 'requests', direction: 'desc' });
  const [shown, setShown] = useState(8);
  const total = insightsOperations.length;
  const more = Math.min(25, total - shown);

  return (
    <InsightsBlock
      variant="tray"
      label="Operations"
      state={state}
      empty={noFilterMatch}
      description="Sorted by requests. Impact is requests × p95, so it ranks what’s worth making faster. Click a row to see its clients, latency and the fields it touches."
    >
      <Table
        label="Operations"
        density="comfortable"
        columns={operationColumns()}
        rows={sorted(sort).slice(0, shown)}
        rowKey={operationKey}
        rowHref={row => `#${operationKey(row)}`}
        sort={sort}
        onSortChange={setSort}
        footer={{
          text: `Showing ${shown} of ${total}`,
          action:
            more > 0
              ? { label: `Show ${more} more`, onClick: () => setShown(shown + more) }
              : undefined,
        }}
      />
    </InsightsBlock>
  );
}

/** Figma's Block / Insights / Client operations, on a client's page. */
export function ClientOperationsBlock({ state }: InsightsBlockOptions): ReactElement {
  return (
    <InsightsBlock
      variant="open"
      label="Operations"
      count={38}
      state={state}
      description="Every operation hive-app sent in this range. Open one to see its latency and who else sends it."
      footer={{
        href: '#/acme/storefront-api/production/insights/clients/hive-app/operations',
        children: 'All 38 operations',
      }}
    >
      <Table
        label="Operations hive-app sent"
        columns={fieldOperationColumns()}
        rows={clientOperations}
        rowKey={row => row.hash}
        rowHref={row => `#${row.hash}`}
      />
    </InsightsBlock>
  );
}

export type OperationKind = keyof typeof operationBodies;

/**
 * Figma's Block / Insights / Operation. The text is a stand-in: the app draws it with the code
 * viewer from AGI, which honeycomb doesn't hold.
 */
export function OperationBlock({
  kind = 'query',
  state,
}: InsightsBlockOptions & { kind?: OperationKind }): ReactElement {
  const body = operationBodies[kind];
  return (
    <InsightsBlock
      variant="tray"
      label="Operation"
      meta={`${kind} · ${body.split('\n').length} lines`}
      state={state}
    >
      <pre className={insightsStyles.code}>{body}</pre>
    </InsightsBlock>
  );
}

/** Figma's Block / Insights / Saved filters. */
export function SavedFiltersBlock({
  state,
  open,
}: InsightsBlockOptions & { open?: string }): ReactElement {
  return (
    <InsightsBlock
      variant="tray"
      label="Filters"
      count={savedFilterRows.length}
      state={state === 'loading' ? 'populated' : state}
      description="Open a row to change what it filters. New filters are saved from the Insights page."
    >
      <SavedFilters open={open} loading={state === 'loading'} />
    </InsightsBlock>
  );
}
