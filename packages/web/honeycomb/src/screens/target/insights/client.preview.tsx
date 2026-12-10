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
import { insightsHead, versionShares } from '../../../fixtures/insights';
import { requestsChart } from '../../../fixtures/insights-charts';
import { insightsPageText } from '../../../fixtures/insights-pages';
import {
  requestsBlockLabels,
  statsBlockLabels,
  tableBlockLabels,
  versionsBlockLabels,
} from '../../../fixtures/labels';
import { statGroups } from '../../../fixtures/stats';
import {
  clientOperations,
  fieldOperationColumns,
  type FieldOperation,
} from '../../../fixtures/tables';
import { FixtureShell } from '../../fixture-shell';
import { SchemaRunSheet } from '../schema/schema-run';
import { blockState, useBlockStyle, useInsightsBar, type InsightsHostProps } from './insights';

export const nav: NavPath = 'Screens/Target/Insights/Client';

const states = ['default', 'loading', 'couldn’t load', 'no operations yet'] as const;

type Props = InsightsHostProps & {
  state: (typeof states)[number];
  /** The client's name, from the link. */
  client: string;
};

const text = insightsPageText;
const words = text.client;
const key = (row: FieldOperation) => `${row.hash}_${row.name}`;

export function InsightsClient({ state, client, links, ...host }: Props): ReactElement {
  const { bar } = useInsightsBar({ ...host, links, clientFilter: false });
  const [retried, setRetried] = useState(false);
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
      <FixtureShell scope="target" startOn={{ section: 'Insights', page: 'Clients' }}>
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
  const failed = state === 'couldn’t load' && !retried;
  const at = blockState(state, retried);
  const retry = () => setRetried(true);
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
    <FixtureShell scope="target" startOn={{ section: 'Insights', page: 'Clients' }}>
      {({ toolbar }) => (
        <PageWide
          toolbar={toolbar}
          head={
            <PageHead
              titleKind="name"
              back={{ children: text.back, href: '#', ...links?.overview }}
              overline={words.overline}
              title={client}
              lede={loading ? undefined : failed ? words.couldntLoad : words.summary}
            />
          }
          bar={bar}
        >
          <StatsBlock
            {...styles.stats}
            state={at}
            items={statGroups.client!}
            labels={statsBlockLabels('This client')}
            onRetry={retry}
          />
          <RequestsBlock
            {...styles.activity}
            state={at}
            unit={unit}
            onUnitChange={setUnit}
            view="line"
            chart={requestsChart({ unit, view: 'line' })}
            labels={requestsBlockLabels('Activity')}
            onRetry={retry}
          />
          <Grid columns={2} gap={8}>
            <TableBlock
              {...styles.operations}
              state={at}
              columns={columns}
              rows={clientOperations}
              rowKey={row => row.hash}
              rowHref={row => links?.operation?.(key(row)).href ?? '#'}
              rowRender={row => links?.operation?.(key(row)).render}
              count={words.operations}
              link={{ href: '#', children: words.allOperations, ...links?.operations }}
              labels={tableBlockLabels('Operations', words.operationsOf(client))}
              onRetry={retry}
            />
            <BarsBlock
              {...styles.versions}
              state={at}
              items={versionShares}
              count={words.versions}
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
 * Figma's Screen / Insights / Client, on Page / Wide: one client's numbers, its activity, the
 * operations it sent and the versions that sent them. An operation opens its page with this client
 * as a filter, and Run on a row opens the run sheet.
 */
export const Client = createPreview({
  layout: 'fullscreen',
  controls: defineControls({
    state: { type: 'select', options: states, default: 'default' },
  }),
  render: values => <InsightsClient key={values.state} {...values} client="hive-app" />,
});
