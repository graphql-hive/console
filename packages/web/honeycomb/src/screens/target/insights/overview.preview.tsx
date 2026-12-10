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
import {
  clientShares,
  clientVersionShares,
  insightsHead,
  insightsListHeads,
  insightsOperations,
  latencyStats,
  trafficStats,
} from '../../../fixtures/insights';
import { heatCellBucket, latencyChart, requestsChart } from '../../../fixtures/insights-charts';
import {
  clientsBlockLabels,
  clientsGrouping,
  latencyBlockLabels,
  operationsBlockLabels,
  requestsBlockLabels,
  showMore,
  statsBlockLabels,
} from '../../../fixtures/labels';
import { statsNoData } from '../../../fixtures/stats';
import { operationColumns, operationKey } from '../../../fixtures/tables';
import { FixtureShell } from '../../fixture-shell';
import {
  blockState,
  InsightsHead,
  insightsStates,
  useBlockStyle,
  useInsightsBar,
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
  /** A heatmap cell was opened: the traces of its six hours and its latency range, in ms. */
  onTracesOpen?: (bucket: { from: number; min: number; max: number }) => void;
};

const noop = () => undefined;
const noLatency = latencyStats.map(({ label }) => ({ label, value: '–', change: 'no requests' }));

export function InsightsOverview({
  state,
  requests,
  latency,
  traces,
  onTracesOpen,
  links,
  ...host
}: Props): ReactElement {
  const { bar } = useInsightsBar({ ...host, links });
  const [retried, setRetried] = useState(false);
  const latencyOf = (view: LatencyView) => {
    const chart = latencyChart({ view, traces });
    return chart.kind === 'heatmap' && traces && onTracesOpen
      ? { ...chart, onCellOpen: (cell: TimeSeriesCell) => onTracesOpen(heatCellBucket(cell)) }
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

  const at = blockState(state, retried);
  const nothing = state === 'nothing matches';
  const retry = () => setRetried(true);
  const total = insightsOperations.length;
  const more = Math.min(25, total - shown);
  const clients = (grouping === 'versions' ? clientVersionShares : clientShares).map(entry =>
    entry.muted ? entry : { ...entry, ...links?.client?.(entry.label) },
  );

  return (
    <FixtureShell scope="target" startOn={{ section: 'Insights', page: 'Overview' }}>
      {({ toolbar }) => (
        <PageWide
          toolbar={toolbar}
          head={
            <InsightsHead
              state={state === 'couldn’t load' && retried ? 'default' : state}
              title={insightsHead.title}
              lede={insightsHead.lede}
              nothing={insightsListHeads.nothing}
              couldntLoad={insightsListHeads.couldntLoad}
            />
          }
          bar={bar}
        >
          <Grid columns={2} gap={8}>
            <StatsBlock
              {...styles.traffic}
              state={at}
              items={nothing ? statsNoData : trafficStats}
              labels={statsBlockLabels('Traffic')}
              onRetry={retry}
            />
            <StatsBlock
              {...styles.latencyStats}
              state={at}
              items={nothing ? noLatency : latencyStats}
              labels={statsBlockLabels('Latency & errors')}
              onRetry={retry}
            />
          </Grid>
          <RequestsBlock
            {...styles.requests}
            state={nothing ? 'no-data' : at}
            unit={unit}
            onUnitChange={setUnit}
            view={requestsView}
            onViewChange={setRequestsView}
            chart={requestsChart({ unit, view: requestsView })}
            labels={requestsBlockLabels()}
            onRetry={retry}
            onEditFilter={noop}
          />
          <Grid columns={2} gap={8}>
            <LatencyBlock
              {...styles.latency}
              state={nothing ? 'no-data' : at}
              view={latencyView}
              onViewChange={setLatencyView}
              chart={latencyOf(latencyView)}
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
              link={{ href: '#', children: 'All 21 clients', ...links?.clients }}
              labels={clientsBlockLabels}
              onRetry={retry}
            />
          </Grid>
          <TableBlock
            {...styles.operations}
            state={nothing ? 'none' : at}
            density="comfortable"
            columns={operationColumns()}
            rows={sortOperations(insightsOperations, sort).slice(0, shown)}
            rowKey={operationKey}
            rowHref={row => links?.operation?.(operationKey(row)).href ?? '#'}
            rowRender={row => links?.operation?.(operationKey(row)).render}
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
            onRetry={retry}
            onEditFilter={noop}
          />
        </PageWide>
      )}
    </FixtureShell>
  );
}

/**
 * Figma's Screen / Insights, on Page / Wide: a target's traffic over the range in the bar. Two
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
  }),
  render: values => <InsightsOverview key={Object.values(values).join('-')} {...values} />,
});
