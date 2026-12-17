import { useState, type ReactElement } from 'react';
import { createPreview, defineControls, type NavPath } from 'react-foundry';
import { BarsBlock } from '../../../components/blocks/bars-block/bars-block';
import {
  RequestsBlock,
  type RequestsUnit,
} from '../../../components/blocks/insights/requests-block';
import { StatsBlock } from '../../../components/blocks/insights/stats-block';
import { TableBlock } from '../../../components/blocks/table-block/table-block';
import { EmptyState } from '../../../components/layouts/empty-state/empty-state';
import { Grid } from '../../../components/layouts/grid/grid';
import { PageHead } from '../../../components/layouts/page-head/page-head';
import { PageWide } from '../../../components/layouts/page/page';
import { insightsHead } from '../../../fixtures/insights';
import { insightsPageText, insightsPageWords } from '../../../fixtures/insights-pages';
import {
  requestsBlockLabels,
  statsBlockLabels,
  tableBlockLabels,
  versionsBlockLabels,
} from '../../../fixtures/labels';
import { Session, sessionControls } from '../../../fixtures/nectar';
import {
  emptyChart,
  toClientOperations,
  toClientStats,
  toClientSummary,
  toRequestsChart,
  toVersionShares,
} from '../../../fixtures/queries/insights';
import { statGroups } from '../../../fixtures/stats';
import { fieldOperationColumns, type FieldOperation } from '../../../fixtures/tables';
import { FixtureShell } from '../../fixture-shell';
import { SchemaRunSheet } from '../schema/schema-run';
import { blockState, useBlockStyle, useInsights, type InsightsHostProps } from './insights';

export const nav: NavPath = 'Screens/Target/Insights/Client';

const states = ['default', 'loading', 'couldn’t load', 'no operations yet'] as const;

type Props = InsightsHostProps & {
  state: (typeof states)[number];
  /** The client's name, from the link. Without one it is the client that sent the most. */
  client?: string;
};

const text = insightsPageText;
const words = text.client;
const key = (row: FieldOperation) => `${row.hash}_${row.name}`;

export function InsightsClient({
  state: forced,
  client: given,
  links,
  ...host
}: Props): ReactElement {
  const nameOf = (offered: { clients: readonly { value: string }[] }) =>
    given ?? offered.clients[0]?.value ?? '';
  const insights = useInsights({
    ...host,
    links,
    clientFilter: false,
    state: forced === 'no operations yet' ? 'default' : forced,
    narrow: offered => ({ clients: [nameOf(offered)] }),
  });
  const { place, bar, filters, period, stats, before, offered, retry } = insights;
  const client = nameOf(offered);
  // A target that answered with no traffic at all, in a period its plan keeps.
  const unused = offered.there && offered.total === 0 && given === undefined;
  const state = forced === 'no operations yet' || unused ? 'no operations yet' : insights.state;
  const [unit, setUnit] = useState<RequestsUnit>('requests');
  const [running, setRunning] = useState<FieldOperation>();
  const styles = {
    stats: useBlockStyle('tray'),
    activity: useBlockStyle('panel'),
    operations: useBlockStyle('open'),
    versions: useBlockStyle('open'),
  };

  if (state === 'no operations yet') {
    return (
      <FixtureShell
        scope="target"
        {...place.shell}
        startOn={{ section: 'Insights', page: 'Clients' }}
      >
        {({ toolbar }) => (
          <PageWide toolbar={toolbar}>
            <EmptyState
              size="page"
              title={text.noUsage.title}
              docsLink={{ label: insightsHead.docs, href: '#' }}
            >
              {text.noUsage.text}
            </EmptyState>
          </PageWide>
        )}
      </FixtureShell>
    );
  }

  const loading = state === 'loading';
  const failed = state === 'couldn’t load';
  const at = blockState(state);
  const operations = toClientOperations(stats, offered.total);
  const versions = toVersionShares(stats);
  // Run on a row opens the run sheet, whether or not the operation takes variables.
  const columns = fieldOperationColumns().map(column =>
    column.kind === 'action'
      ? {
          ...column,
          action: (row: FieldOperation) => ({
            label: row.needsVariables ? 'Run…' : 'Run',
            onClick: () => setRunning(row),
          }),
        }
      : column,
  );

  return (
    <FixtureShell
      scope="target"
      {...place.shell}
      startOn={{ section: 'Insights', page: 'Clients' }}
    >
      {({ toolbar }) => (
        <PageWide
          toolbar={toolbar}
          head={
            <PageHead
              titleKind="name"
              back={{ children: text.back, href: '#', ...links?.overview }}
              overline={words.overline}
              title={client}
              lede={
                loading
                  ? undefined
                  : failed || !stats
                    ? words.couldntLoad
                    : toClientSummary(stats, filters.range)
              }
            />
          }
          bar={bar}
        >
          <StatsBlock
            {...styles.stats}
            state={at}
            items={toClientStats(stats, before, period, statGroups.client!)}
            labels={statsBlockLabels('This client')}
            onRetry={retry}
          />
          <RequestsBlock
            {...styles.activity}
            state={at}
            unit={unit}
            onUnitChange={setUnit}
            view="line"
            chart={stats ? toRequestsChart(stats, period, { unit, view: 'line' }) : emptyChart}
            labels={requestsBlockLabels('Activity')}
            onRetry={retry}
          />
          <Grid columns={2} gap={8}>
            <TableBlock
              {...styles.operations}
              state={at}
              columns={columns}
              rows={operations}
              rowKey={row => row.hash}
              rowHref={row => links?.operation?.(key(row)).href ?? '#'}
              rowRender={row => links?.operation?.(key(row)).render}
              count={operations.length}
              link={{
                href: '#',
                children: insightsPageWords.allOperations(operations.length),
                ...links?.operations,
              }}
              labels={tableBlockLabels('Operations', words.operationsOf(client))}
              onRetry={retry}
            />
            <BarsBlock
              {...styles.versions}
              state={at}
              items={versions}
              count={versions.length}
              labels={versionsBlockLabels}
              onRetry={retry}
            />
          </Grid>
          {running ? (
            <SchemaRunSheet
              sheet={{ kind: 'variables', title: `Run ${running.name}` }}
              onClose={() => setRunning(undefined)}
            />
          ) : null}
        </PageWide>
      )}
    </FixtureShell>
  );
}

/**
 * Figma's Screen / Insights / Client, on Page / Wide, from nectar: one client's numbers, its
 * activity, the operations it sent and the versions that sent them, for the bar's range and
 * filters. Outside a router it is the client that sent the most. An operation opens its page with this client
 * as a filter, and Run on a row opens the run sheet.
 */
export const Client = createPreview({
  layout: 'fullscreen',
  controls: defineControls({
    state: { type: 'select', options: states, default: 'default' },
    ...sessionControls,
  }),
  render: ({ state, ...session }) => (
    <Session {...session}>
      <InsightsClient key={state} state={state} />
    </Session>
  ),
});
