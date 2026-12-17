import { useState, type ReactElement } from 'react';
import { createPreview, defineControls, type NavPath } from 'react-foundry';
import { BarsBlock } from '../../../components/blocks/bars-block/bars-block';
import { LatencyBlock, type LatencyView } from '../../../components/blocks/insights/latency-block';
import {
  RequestsBlock,
  type RequestsUnit,
  type RequestsView,
} from '../../../components/blocks/insights/requests-block';
import { StatsBlock } from '../../../components/blocks/insights/stats-block';
import { TableBlock } from '../../../components/blocks/table-block/table-block';
import type { TableSort } from '../../../components/data/table/table';
import type { TimeSeriesCell } from '../../../components/data/time-series/time-series';
import { Grid } from '../../../components/layouts/grid/grid';
import { PageWide } from '../../../components/layouts/page/page';
import { insightsListHeads, insightsWords, latencyStats } from '../../../fixtures/insights';
import {
  clientsBlockLabels,
  clientsGrouping,
  latencyBlockLabels,
  operationsBlockLabels,
  requestsBlockLabels,
  showMore,
  statsBlockLabels,
} from '../../../fixtures/labels';
import { Session, sessionControls } from '../../../fixtures/nectar';
import {
  emptyChart,
  heatmapBucket,
  toClientShares,
  toInsightsTitle,
  toLatencyChart,
  toLatencyStats,
  toOperationRows,
  toRequestsChart,
  toTrafficStats,
} from '../../../fixtures/queries/insights';
import { statsNoData } from '../../../fixtures/stats';
import { operationColumns, operationKey } from '../../../fixtures/tables';
import { FixtureShell } from '../../fixture-shell';
import {
  blockState,
  InsightsHead,
  insightsStates,
  useBlockStyle,
  useInsights,
  type InsightsHostProps,
  type InsightsState,
} from './insights';
import { sortOperations } from './operations';

export const nav: NavPath = 'Screens/Target/Insights/Overview';

const requestViews = ['line', 'bars'] as const;
const latencyViews = ['line', 'histogram', 'heatmap'] as const;

type Props = InsightsHostProps & {
  state: InsightsState;
  /** The chart Requests over time opens on. */
  requests: RequestsView;
  /** The chart Latency opens on. */
  latency: LatencyView;
  /** Off is a target that sends no traces: the heatmap's cells open nothing. */
  traces: boolean;
  /** A heatmap cell was opened: where its time starts and its latency range, in ms. */
  onTracesOpen?: (bucket: { from: number; min: number; max: number }) => void;
};

const noop = () => undefined;
const noLatency = latencyStats.map(({ label }) => ({ label, value: '–', change: 'no requests' }));

export function InsightsOverview({
  state: forced,
  requests,
  latency,
  traces,
  onTracesOpen,
  links,
  ...host
}: Props): ReactElement {
  const { place, bar, filters, period, range, stats, before, state, retry } = useInsights({
    ...host,
    links,
    state: forced,
  });
  const latencyOf = (view: LatencyView) => {
    if (!stats) {
      return undefined;
    }
    const chart = toLatencyChart(stats, period, { view, traces });
    return chart.kind === 'heatmap' && traces && onTracesOpen
      ? {
          ...chart,
          onCellOpen: (cell: TimeSeriesCell) => onTracesOpen(heatmapBucket(stats, period, cell)),
        }
      : chart;
  };
  const [unit, setUnit] = useState<RequestsUnit>('requests');
  const [requestsView, setRequestsView] = useState(requests);
  const [latencyView, setLatencyView] = useState(latency);
  const [grouping, setGrouping] = useState('clients');
  const [sort, setSort] = useState<TableSort>({ key: 'requests', direction: 'desc' });
  const [shown, setShown] = useState(8);
  const styles = {
    traffic: useBlockStyle('tray'),
    latencyStats: useBlockStyle('tray'),
    requests: useBlockStyle('panel'),
    latency: useBlockStyle('open'),
    clients: useBlockStyle('open'),
    operations: useBlockStyle('tray'),
  };

  const at = blockState(state);
  const nothing = state === 'nothing matches';
  const operations = toOperationRows(stats);
  const total = operations.length;
  const more = Math.min(25, total - shown);
  const clients = toClientShares(stats, grouping).map(entry =>
    'muted' in entry ? entry : { ...entry, ...links?.client?.(entry.label) },
  );
  const requestsOf = stats
    ? toRequestsChart(stats, period, { unit, view: requestsView })
    : undefined;
  const latencyOn = latencyOf(latencyView);

  return (
    <FixtureShell
      scope="target"
      {...place.shell}
      startOn={{ section: 'Insights', page: 'Overview' }}
    >
      {({ toolbar }) => (
        <PageWide
          toolbar={toolbar}
          head={
            <InsightsHead
              state={state}
              title={toInsightsTitle(stats, filters.range)}
              lede={insightsWords.lede(place.target)}
              nothing={insightsWords.nothing(range)}
              couldntLoad={insightsListHeads.couldntLoad}
            />
          }
          bar={bar}
        >
          <Grid columns={2} gap={8}>
            <StatsBlock
              {...styles.traffic}
              state={at}
              items={nothing ? statsNoData : toTrafficStats(stats, before, period)}
              labels={statsBlockLabels('Traffic')}
              onRetry={retry}
            />
            <StatsBlock
              {...styles.latencyStats}
              state={at}
              items={nothing ? noLatency : toLatencyStats(stats, before)}
              labels={statsBlockLabels('Latency & errors')}
              onRetry={retry}
            />
          </Grid>
          <RequestsBlock
            {...styles.requests}
            state={nothing ? 'no-data' : requestsOf ? at : 'loading'}
            unit={unit}
            onUnitChange={setUnit}
            view={requestsView}
            onViewChange={setRequestsView}
            chart={requestsOf ?? emptyChart}
            labels={requestsBlockLabels()}
            onRetry={retry}
            onEditFilter={noop}
          />
          <Grid columns={2} gap={8}>
            <LatencyBlock
              {...styles.latency}
              state={nothing ? 'no-data' : latencyOn ? at : 'loading'}
              view={latencyView}
              onViewChange={setLatencyView}
              chart={latencyOn ?? emptyChart}
              labels={latencyBlockLabels()}
              onRetry={retry}
              onEditFilter={noop}
            />
            <BarsBlock
              {...styles.clients}
              state={nothing ? 'empty' : at}
              items={clients}
              grouping={{
                'aria-label': clientsGrouping.label,
                value: grouping,
                onValueChange: setGrouping,
                options: clientsGrouping.options,
              }}
              link={{
                href: '#',
                children: insightsWords.allClients(stats?.clients.edges.length ?? 0),
                ...links?.clients,
              }}
              labels={clientsBlockLabels}
              onRetry={retry}
            />
          </Grid>
          <TableBlock
            {...styles.operations}
            state={nothing ? 'none' : at}
            density="comfortable"
            columns={operationColumns()}
            rows={sortOperations(operations, sort).slice(0, shown)}
            rowKey={operationKey}
            rowHref={row => links?.operation?.(operationKey(row)).href ?? '#'}
            rowRender={row => links?.operation?.(operationKey(row)).render}
            sort={sort}
            onSortChange={setSort}
            tableFooter={{
              text: showMore.showing(Math.min(shown, total), total),
              action:
                more > 0
                  ? { label: showMore.more(more), onClick: () => setShown(shown + more) }
                  : undefined,
            }}
            labels={operationsBlockLabels}
            onRetry={retry}
            onEditFilter={noop}
          />
        </PageWide>
      )}
    </FixtureShell>
  );
}

/**
 * Figma's Screen / Insights, on Page / Wide, with nectar's traffic of the target the shell is in,
 * for the range and filters in the bar. Two
 * trays of stats, Requests over time, Latency beside Clients, then the operations. Each chart's
 * switch changes how it is drawn, a client and an operation open their own pages, and the links
 * under Clients and Operations open the whole lists.
 */
export const Overview = createPreview({
  layout: 'fullscreen',
  controls: defineControls({
    state: { type: 'select', options: insightsStates, default: 'default' },
    requests: { type: 'radio', options: requestViews, default: 'line' },
    latency: { type: 'radio', options: latencyViews, default: 'line' },
    traces: { type: 'boolean', default: true },
    ...sessionControls,
  }),
  render: ({ viewAs, reset, ...values }) => (
    <Session viewAs={viewAs} reset={reset}>
      <InsightsOverview key={Object.values(values).join('-')} {...values} />
    </Session>
  ),
});
