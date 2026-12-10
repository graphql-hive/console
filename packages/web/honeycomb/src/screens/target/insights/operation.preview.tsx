import { useState, type ReactElement } from 'react';
import { createPreview, defineControls, type NavPath } from 'react-foundry';
import { Banner } from '@graphql-hive/honeycomb-primitives';
import { BarsBlock } from '../../../components/blocks/bars-block/bars-block';
import { LatencyBlock, type LatencyView } from '../../../components/blocks/insights/latency-block';
import { OperationBlock } from '../../../components/blocks/insights/operation-block';
import {
  RequestsBlock,
  type RequestsUnit,
  type RequestsView,
} from '../../../components/blocks/insights/requests-block';
import { StatsBlock } from '../../../components/blocks/insights/stats-block';
import { ToastProvider, useToast } from '../../../components/floating/toast/toast';
import { EmptyState } from '../../../components/layouts/empty-state/empty-state';
import { Grid } from '../../../components/layouts/grid/grid';
import { PageHead } from '../../../components/layouts/page-head/page-head';
import { PageWide } from '../../../components/layouts/page/page';
import { Stack } from '../../../components/layouts/stack/stack';
import { insightsHead, insightsOperations, operationBodies } from '../../../fixtures/insights';
import { latencyChart, requestsChart } from '../../../fixtures/insights-charts';
import {
  insightsOperationForClient,
  insightsOperationNoRequests,
  insightsOperationPages,
  insightsPageText,
  type InsightsOperationKind,
} from '../../../fixtures/insights-pages';
import {
  barsBlockLabels,
  clientsGrouping,
  latencyBlockLabels,
  operationBlockLabels,
  requestsBlockLabels,
  statsBlockLabels,
  toastLabels,
} from '../../../fixtures/labels';
import { FixtureShell } from '../../fixture-shell';
import { SchemaRunSheet, type RunSheetKind } from '../schema/schema-run';
import { blockState, useBlockStyle, useInsightsBar, type InsightsHostProps } from './insights';
import { noInsightsFilters, type InsightsFilters } from './insights-bar';

export const nav: NavPath = 'Screens/Target/Insights/Operation';

const states = [
  'default',
  'no requests',
  'loading',
  'couldn’t load',
  'not found',
  'no operations yet',
] as const;
const kinds = ['query', 'mutation', 'subscription'] as const;

type Props = InsightsHostProps & {
  state: (typeof states)[number];
  /** The operation Figma draws for this kind. */
  kind: InsightsOperationKind;
  /** Another operation, by its hash and name: `be42_LatestSchemaVersion`. It shows its kind's numbers. */
  operation?: string;
  /** Opens on the run sheet. */
  sheet?: boolean;
};

const text = insightsPageText;
const words = text.operation;
const noop = () => undefined;
const keyOf = ({ hash, name }: { hash: string; name: string }) => `${hash}_${name}`;
const sheetOf: Record<InsightsOperationKind, RunSheetKind> = {
  query: 'variables',
  mutation: 'mutation',
  subscription: 'subscription',
};

// The name and hash come from the link. The kind is what the fixtures know of that operation.
const read = (key: string | undefined, kind: InsightsOperationKind) => {
  const drawn = Object.entries(insightsOperationPages).find(
    ([, page]) => key === undefined || key === keyOf(page),
  );
  if (key === undefined || drawn) {
    const found = key === undefined ? kind : (drawn![0] as InsightsOperationKind);
    return { kind: found, ...insightsOperationPages[found], body: operationBodies[found] };
  }
  const [hash = '', ...rest] = key.split('_');
  const name = rest.join('_');
  const listed = insightsOperations.find(row => keyOf(row) === key)?.kind ?? 'query';
  const page = insightsOperationPages[listed];
  return {
    ...page,
    kind: listed,
    hash,
    name,
    body: operationBodies[listed].replace(page.name, name),
  };
};

export function InsightsOperation({
  state,
  kind: givenKind,
  operation,
  sheet = false,
  links,
  ...host
}: Props): ReactElement {
  const toasts = useToast();
  const { bar, filters } = useInsightsBar({ ...host, links, operationFilter: false });
  const found = read(operation, givenKind);
  const { kind, hash, name, body } = found;
  const client = filters.clients.length === 1 ? filters.clients[0] : undefined;
  const page =
    client && kind === 'query' ? { ...found, ...insightsOperationForClient(client) } : found;

  const [retried, setRetried] = useState(false);
  const [running, setRunning] = useState(sheet);
  const [unit, setUnit] = useState<RequestsUnit>('requests');
  const [requestsView, setRequestsView] = useState<RequestsView>('line');
  const [latencyView, setLatencyView] = useState<LatencyView>('line');
  const [grouping, setGrouping] = useState('clients');
  const styles = {
    operation: useBlockStyle('tray'),
    traffic: useBlockStyle('tray'),
    latencyStats: useBlockStyle('tray'),
    requests: useBlockStyle('panel'),
    latency: useBlockStyle('open'),
    clients: useBlockStyle('open'),
  };

  const back = { children: text.back, href: '#', ...links?.overview };

  if (state === 'no operations yet' || state === 'not found') {
    return (
      <FixtureShell scope="target" startOn={{ section: 'Insights', page: 'Operations' }}>
        {({ toolbar }) =>
          state === 'not found' ? (
            <PageWide
              toolbar={toolbar}
              head={
                <PageHead
                  back={back}
                  overline={words.notFound.overline}
                  title={words.notFound.title}
                  lede={words.notFound.lede}
                />
              }
            >
              {null}
            </PageWide>
          ) : (
            <PageWide toolbar={toolbar}>
              <EmptyState
                size="page"
                title={text.noUsage.title}
                docsLink={{ label: insightsHead.docs, href: '#' }}
              >
                {text.noUsage.text}
              </EmptyState>
            </PageWide>
          )
        }
      </FixtureShell>
    );
  }

  const loading = state === 'loading';
  const failed = state === 'couldn’t load' && !retried;
  const none = state === 'no requests';
  const subscription = kind === 'subscription';
  const at = blockState(none ? 'default' : state, retried);
  const retry = () => setRetried(true);
  const noData = { noData: words.noRequests, editFilter: words.changeRange };

  const copy = () => {
    void navigator.clipboard?.writeText(body);
    toasts.add({ tone: 'success', title: words.copied });
  };

  const operationBlock = (
    <OperationBlock
      {...styles.operation}
      // The text loads apart from the numbers, so it stays when they fail.
      state={loading ? 'loading' : 'populated'}
      body={body}
      meta={words.meta(kind, body)}
      labels={operationBlockLabels()}
    />
  );

  return (
    <FixtureShell
      scope="target"
      startOn={{ section: 'Insights', page: 'Operations' }}
      action={
        loading
          ? undefined
          : {
              label: words.run,
              onClick: () => setRunning(true),
              split: { label: words.more, items: [{ label: words.copy, onSelect: copy }] },
            }
      }
    >
      {({ toolbar }) => (
        <PageWide
          toolbar={toolbar}
          head={
            <PageHead
              titleKind="name"
              back={back}
              // The link holds the name and the hash, not the kind.
              overline={words.overline(loading ? 'operation' : kind, hash)}
              title={name}
              lede={
                loading
                  ? undefined
                  : failed
                    ? words.couldntLoad
                    : none
                      ? words.noRequests
                      : page.summary
              }
            />
          }
          bar={subscription ? undefined : bar}
        >
          {subscription ? (
            <>
              <Banner
                tone="info"
                lead={words.subscription.lead}
                link={{ label: words.subscription.link, href: '#' }}
              >
                {words.subscription.text}
              </Banner>
              <Grid columns={2} gap={8}>
                {operationBlock}
              </Grid>
            </>
          ) : (
            <>
              <Grid columns={2} gap={8}>
                {operationBlock}
                <Stack gap={8}>
                  <StatsBlock
                    {...styles.traffic}
                    state={at}
                    items={none ? insightsOperationNoRequests.traffic : page.traffic}
                    labels={statsBlockLabels('Traffic')}
                    onRetry={retry}
                  />
                  <StatsBlock
                    {...styles.latencyStats}
                    state={at}
                    items={none ? insightsOperationNoRequests.latency : page.latency}
                    labels={statsBlockLabels('Latency & errors')}
                    onRetry={retry}
                  />
                </Stack>
              </Grid>
              <RequestsBlock
                {...styles.requests}
                state={none ? 'no-data' : at}
                unit={unit}
                onUnitChange={setUnit}
                view={requestsView}
                onViewChange={setRequestsView}
                chart={requestsChart({ unit, view: requestsView })}
                labels={{ ...requestsBlockLabels(), ...noData }}
                onRetry={retry}
                onEditFilter={noop}
              />
              <Grid columns={2} gap={8}>
                <LatencyBlock
                  {...styles.latency}
                  state={none ? 'no-data' : at}
                  view={latencyView}
                  onViewChange={setLatencyView}
                  chart={latencyChart({ view: latencyView })}
                  labels={{ ...latencyBlockLabels(), ...noData, descriptions: words.latency }}
                  onRetry={retry}
                  onEditFilter={noop}
                />
                <BarsBlock
                  {...styles.clients}
                  state={none ? 'empty' : at}
                  items={page.clients.map(entry => ({
                    ...entry,
                    href: '#',
                    ...links?.client?.(entry.label),
                  }))}
                  grouping={{
                    'aria-label': clientsGrouping.label,
                    value: grouping,
                    onValueChange: setGrouping,
                    options: clientsGrouping.options,
                  }}
                  labels={barsBlockLabels('Clients', {
                    description: words.clients,
                    empty: 'No clients reported operations in the last 7 days.',
                  })}
                  onRetry={retry}
                />
              </Grid>
            </>
          )}
          {running ? (
            <SchemaRunSheet
              sheet={{ kind: sheetOf[kind], title: `${words.run} ${name}` }}
              onClose={() => setRunning(false)}
            />
          ) : null}
        </PageWide>
      )}
    </FixtureShell>
  );
}

type Values = Pick<Props, 'state' | 'kind'> & { client: boolean; sheet: boolean };

/** The screen outside a router: `client` is the page opened from admin-app's, its filter carried. */
export function TargetInsightsOperation({ client, ...values }: Values): ReactElement {
  const [filters, setFilters] = useState<InsightsFilters>({
    ...noInsightsFilters,
    clients: client ? ['admin-app'] : [],
  });
  return (
    <ToastProvider labels={toastLabels}>
      <InsightsOperation {...values} filters={filters} onFiltersChange={setFilters} />
    </ToastProvider>
  );
}

/**
 * Figma's Screen / Insights / Operation, on Page / Wide: one operation's text, numbers, charts and
 * clients. Run opens the run sheet, and nothing is sent. A subscription has its text and a note,
 * and nothing else yet. Opened from a client's page, the client stays as a filter and the numbers
 * are that client's.
 */
export const Operation = createPreview({
  layout: 'fullscreen',
  controls: defineControls({
    state: { type: 'select', options: states, default: 'default' },
    kind: { type: 'radio', options: kinds, default: 'query' },
    client: { type: 'boolean', default: false },
    sheet: { type: 'boolean', default: false },
  }),
  render: values => <TargetInsightsOperation key={Object.values(values).join('-')} {...values} />,
});
