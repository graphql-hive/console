import { useState, type ReactElement } from 'react';
import { createPreview, defineControls, type NavPath } from 'react-foundry';
import { Banner, ToastProvider, useToast } from '@graphql-hive/honeycomb-primitives';
import { BarsBlock } from '../../../components/blocks/bars-block/bars-block';
import { LatencyBlock, type LatencyView } from '../../../components/blocks/insights/latency-block';
import { OperationBlock } from '../../../components/blocks/insights/operation-block';
import {
  RequestsBlock,
  type RequestsUnit,
  type RequestsView,
} from '../../../components/blocks/insights/requests-block';
import { StatsBlock } from '../../../components/blocks/insights/stats-block';
import { EmptyState } from '../../../components/layouts/empty-state/empty-state';
import { Grid } from '../../../components/layouts/grid/grid';
import { PageHead } from '../../../components/layouts/page-head/page-head';
import { PageWide } from '../../../components/layouts/page/page';
import { Stack } from '../../../components/layouts/stack/stack';
import { insightsHead, operationBodies } from '../../../fixtures/insights';
import {
  insightsOperationNoRequests,
  insightsOperationPages,
  insightsPageText,
  insightsPageWords,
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
import {
  nectar,
  Session,
  sessionControls,
  useAnswer,
  type SessionValues,
} from '../../../fixtures/nectar';
import {
  emptyChart,
  InsightsBarDocument,
  InsightsOperationDocument,
  periodOf,
  toClientShares,
  toLatencyChart,
  toLatencyStats,
  toOperationSummary,
  toOperationTraffic,
  toRequestsChart,
} from '../../../fixtures/queries/insights';
import { FixtureShell, useScreenPlace } from '../../fixture-shell';
import { SchemaRunSheet, type RunSheetKind } from '../schema/schema-run';
import { blockState, useBlockStyle, useInsights, type InsightsHostProps } from './insights';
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
  /** Without `operation`, the kind whose most sent operation the page opens on. */
  kind: InsightsOperationKind;
  /** The operation, by its hash and name as the link holds them: `be42_LatestSchemaVersion`. */
  operation?: string;
  /** Opens on the run sheet. */
  sheet?: boolean;
};

const text = insightsPageText;
const words = text.operation;
const noop = () => undefined;
const sheetOf: Record<InsightsOperationKind, RunSheetKind> = {
  query: 'variables',
  mutation: 'mutation',
  subscription: 'subscription',
};

const numbersOf = (state: (typeof states)[number]) =>
  state === 'no requests'
    ? 'nothing matches'
    : state === 'loading' || state === 'couldn’t load'
      ? state
      : 'default';

export function InsightsOperation({
  state: forced,
  kind: givenKind,
  operation,
  sheet = false,
  links,
  ...host
}: Props): ReactElement {
  const toasts = useToast();
  const hashOf = (offered: { firstOf: (kind?: string) => string | undefined }) =>
    operation?.split('_')[0] ?? offered.firstOf(givenKind) ?? '';
  const insights = useInsights({
    ...host,
    links,
    operationFilter: false,
    state: numbersOf(forced),
    narrow: offered => ({ operations: [hashOf(offered)] }),
  });
  const { place, bar, filters, period, range, stats, before, offered, retry } = insights;
  const asked = hashOf(offered);
  const read = useAnswer(InsightsOperationDocument, { target: insights.target, hash: asked })
    ?.target?.operation;
  // nectar's world has no subscription to open, so the preview's subscription is the drawn one.
  const drawn =
    operation === undefined && givenKind === 'subscription' && !read
      ? { ...insightsOperationPages.subscription, body: operationBodies.subscription }
      : undefined;
  const kind: InsightsOperationKind = drawn
    ? 'subscription'
    : ((read?.type.toLowerCase() as InsightsOperationKind | undefined) ?? givenKind);
  const hash = drawn?.hash ?? read?.hash ?? asked;
  const name = drawn?.name ?? read?.name ?? operation?.split('_').slice(1).join('_') ?? '';
  const body = drawn?.body ?? read?.body ?? '';
  const portion = offered.shareOf(asked);
  const state =
    forced === 'not found' || forced === 'no operations yet'
      ? forced
      : drawn
        ? forced
        : offered.there && offered.total === 0 && operation === undefined
          ? 'no operations yet'
          : offered.there && !read
            ? 'not found'
            : insights.state === 'nothing matches'
              ? 'no requests'
              : insights.state;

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
      <FixtureShell
        scope="target"
        {...place.shell}
        startOn={{ section: 'Insights', page: 'Operations' }}
      >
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
  const failed = state === 'couldn’t load';
  const none = state === 'no requests';
  const subscription = kind === 'subscription';
  const at = blockState(none ? 'default' : state);
  const noRequests = insightsPageWords.operationNoRequests(range);
  const noData = { noData: noRequests, editFilter: words.changeRange };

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
      {...place.shell}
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
                  : drawn
                    ? drawn.summary
                    : failed || !stats
                      ? words.couldntLoad
                      : none
                        ? noRequests
                        : toOperationSummary(stats, filters.range, portion)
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
                    items={
                      none || !stats
                        ? insightsOperationNoRequests.traffic
                        : toOperationTraffic(
                            stats,
                            before,
                            period,
                            portion,
                            insightsOperationPages.query.traffic,
                          )
                    }
                    labels={statsBlockLabels('Traffic')}
                    onRetry={retry}
                  />
                  <StatsBlock
                    {...styles.latencyStats}
                    state={at}
                    items={
                      none || !stats
                        ? insightsOperationNoRequests.latency
                        : toLatencyStats(stats, before)
                    }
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
                chart={
                  stats ? toRequestsChart(stats, period, { unit, view: requestsView }) : emptyChart
                }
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
                  chart={
                    stats
                      ? toLatencyChart(stats, period, { view: latencyView, traces: false })
                      : emptyChart
                  }
                  labels={{ ...latencyBlockLabels(), ...noData, descriptions: words.latency }}
                  onRetry={retry}
                  onEditFilter={noop}
                />
                <BarsBlock
                  {...styles.clients}
                  state={none ? 'empty' : at}
                  items={toClientShares(stats, grouping, 12).map(entry =>
                    'muted' in entry
                      ? entry
                      : { ...entry, href: '#', ...links?.client?.(entry.label) },
                  )}
                  grouping={{
                    'aria-label': clientsGrouping.label,
                    value: grouping,
                    onValueChange: setGrouping,
                    options: clientsGrouping.options,
                  }}
                  labels={barsBlockLabels('Clients', {
                    description: words.clients,
                    empty: insightsPageWords.noClients(range),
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

// The page opened from a client's: the filter that client's page carries over.
function FromClient({ client, ...values }: Values): ReactElement {
  const place = useScreenPlace('target');
  const first = useAnswer(InsightsBarDocument, {
    organizationSlug: place.organization,
    target: {
      bySelector: {
        organizationSlug: place.organization,
        projectSlug: place.project,
        targetSlug: place.target,
      },
    },
    period: periodOf(noInsightsFilters.range, nectar.now),
  })?.target?.operationsStats.clients.edges[0]?.node.name;
  const [filters, setFilters] = useState<InsightsFilters>(noInsightsFilters);
  const [carried, setCarried] = useState(client);
  return (
    <InsightsOperation
      {...values}
      filters={carried && first ? { ...filters, clients: [first] } : filters}
      onFiltersChange={next => {
        setCarried(false);
        setFilters(next);
      }}
    />
  );
}

/** The screen outside a router: `client` is the page opened from a client's, its filter carried. */
export function TargetInsightsOperation(values: Values): ReactElement {
  return (
    <ToastProvider labels={toastLabels}>
      <FromClient {...values} />
    </ToastProvider>
  );
}

/**
 * Figma's Screen / Insights / Operation, on Page / Wide, from nectar: one operation's text, and
 * its numbers, charts and clients for the bar's range and filters. Run opens the run sheet, and nothing is sent. A subscription has its text and a note,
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
    ...sessionControls,
  }),
  render: ({ viewAs, reset, ...values }: Values & SessionValues) => (
    <Session viewAs={viewAs} reset={reset}>
      <TargetInsightsOperation key={Object.values(values).join('-')} {...values} />
    </Session>
  ),
});
