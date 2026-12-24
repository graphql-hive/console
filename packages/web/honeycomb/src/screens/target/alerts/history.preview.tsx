import { useState, type ReactElement } from 'react';
import { createPreview, defineControls, type NavPath } from 'react-foundry';
import { ToastProvider } from '@graphql-hive/honeycomb-primitives';
import { DataBlock } from '../../../components/blocks/block/data-block';
import { NoAccessBlock } from '../../../components/blocks/no-access-block/no-access-block';
import { TableBlock } from '../../../components/blocks/table-block/table-block';
import type { TableColumn } from '../../../components/data/table/table';
import { TimeSeries } from '../../../components/data/time-series/time-series';
import type { DateRangeText } from '../../../components/filters/date-range-menu/date-range-menu';
import { FilterMenu } from '../../../components/filters/filter-menu/filter-menu';
import { FilterPanel } from '../../../components/filters/filter-panel/filter-panel';
import { FilterRow, type FilterChipProps } from '../../../components/filters/filter-row/filter-row';
import type { AlertFormValues } from '../../../components/forms/alert-form/alert-form';
import { ControlsRow } from '../../../components/layouts/controls-row/controls-row';
import { EmptyState } from '../../../components/layouts/empty-state/empty-state';
import { PageHead } from '../../../components/layouts/page-head/page-head';
import { PageWide } from '../../../components/layouts/page/page';
import {
  dataBlockLabels,
  filterRowLabels,
  tableBlockLabels,
  toastLabels,
} from '../../../fixtures/labels';
import {
  alertChartMeta,
  alertFiringsChart,
  alertHistoryHead,
  alertSeverities,
  alertStateNames,
  alertTypes,
  metricAlertsText,
  type AlertChange,
} from '../../../fixtures/metric-alert-pages';
import { nectar, send, Session, sessionControls, useAnswer } from '../../../fixtures/nectar';
import { periodOf } from '../../../fixtures/queries/insights';
import {
  AddMetricAlertRuleDocument,
  AlertFormOptionsDocument,
  AlertHistoryDocument,
  toAlertChanges,
  toAlertFiringsChart,
  toAlertFormOptions,
  toAlertHistoryCounts,
  toAlertInput,
} from '../../../fixtures/queries/metric-alerts';
import { useDateFilter } from '../../date-chip';
import { FixtureShell, useScreenPlace } from '../../fixture-shell';
import { AlertSheet } from './alert-sheet';
import { alertStatus, newAlertAction } from './alerts';

export const nav: NavPath = 'Screens/Target/Alerts/History';

const states = [
  'default',
  'nothing fired',
  'nothing matches',
  'no rules yet',
  'view only',
  'loading',
  'couldn’t load',
  'no access',
] as const;

type AlertHistoryFilters = {
  /** A severity's name, or `all`. */
  severity: string;
  /** A type's name, or `all`. */
  type: string;
  range: DateRangeText;
};

type Props = {
  state: (typeof states)[number];
};

const text = metricAlertsText;
const words = text.history;
const docsLink = { href: '#', children: text.docs };
const noAlertHistoryFilters: AlertHistoryFilters = {
  severity: 'all',
  type: 'all',
  range: { from: 'now-7d', to: 'now' },
};
const step = 12;

const quiet = (
  key: 'type' | 'severity',
  header: string,
  width: number | string,
): TableColumn<AlertChange> => ({
  key,
  header,
  width,
  font: 'interface',
  tone: 'secondary',
  value: row => row[key],
});

const columns: TableColumn<AlertChange>[] = [
  {
    key: 'when',
    header: 'When',
    width: 112,
    font: 'code',
    tone: 'secondary',
    value: row => row.when,
  },
  { key: 'name', header: 'Alert', width: 210, font: 'interface', value: row => row.name },
  {
    key: 'state',
    header: 'State',
    kind: 'custom',
    width: 110,
    render: row => alertStatus(row.state),
  },
  {
    key: 'was',
    header: 'Was',
    width: 90,
    font: 'interface',
    tone: 'secondary',
    value: row => alertStateNames[row.was],
  },
  quiet('type', 'Type', 'minmax(6rem, 1fr)'),
  quiet('severity', 'Severity', 80),
  { key: 'value', header: 'Value', align: 'end', width: 90, font: 'code', value: row => row.value },
  {
    key: 'threshold',
    header: 'Threshold',
    align: 'end',
    width: 120,
    font: 'code',
    tone: 'secondary',
    value: row => row.threshold,
  },
];

const options = (all: string, names: readonly string[]) => [
  { value: 'all', label: all },
  ...names.map(name => ({ value: name, label: name })),
];

function AlertHistory({ state }: Props): ReactElement {
  const [filters, setFilters] = useState<AlertHistoryFilters>(
    state === 'nothing matches'
      ? // Figma's nothing-matches frame: no Info alert watches the error rate.
        { ...noAlertHistoryFilters, severity: 'Info', type: 'Error rate' }
      : noAlertHistoryFilters,
  );
  const set = (next: Partial<AlertHistoryFilters>) => setFilters({ ...filters, ...next });
  const [menuOpen, setMenuOpen] = useState(false);
  const [shown, setShown] = useState(step);
  const [retried, setRetried] = useState(false);
  const date = useDateFilter(filters.range, range => {
    set({ range });
    setMenuOpen(false);
  });
  const { organization, project, target, shell: place } = useScreenPlace('target');
  const period = periodOf(filters.range, nectar.now);
  const reference = {
    bySelector: { organizationSlug: organization, projectSlug: project, targetSlug: target },
  };
  const data = useAnswer(AlertHistoryDocument, { target: reference, ...period });
  const formOptions = toAlertFormOptions(
    useAnswer(AlertFormOptionsDocument, { target: reference }),
  );
  const [open, setOpen] = useState(false);
  const counts = toAlertHistoryCounts(data);
  const asked = toAlertChanges(data);
  const firings = toAlertFiringsChart(data, period);

  const viewOnly = state === 'view only' || data?.target?.project.viewerCanModifyAlerts === false;
  const limit = data?.target?.metricAlertRulesLimit;
  const atLimit = limit != null && counts.rules >= limit;
  const action = newAlertAction(
    viewOnly ? 'view only' : atLimit ? 'limit reached' : undefined,
    () => setOpen(true),
  );
  // The same sheet and the same mutation as New alert on Rules.
  const sheet = (
    <AlertSheet
      mode="new"
      open={open}
      onOpenChange={next => (next ? undefined : setOpen(false))}
      options={formOptions}
      onSend={(values: AlertFormValues) =>
        send(AddMetricAlertRuleDocument, {
          input: { ...toAlertInput(values), target: reference },
        })
      }
    />
  );
  const shell = {
    scope: 'target',
    ...place,
    startOn: { section: 'Metric Alerts', page: 'History' },
  } as const;

  if (state === 'no access') {
    return (
      <FixtureShell {...shell}>
        {({ toolbar }) => (
          <PageWide toolbar={toolbar} head={<PageHead titleKind="name" title={text.name} />}>
            <NoAccessBlock labels={{ title: text.name, message: text.noAccess }} />
          </PageWide>
        )}
      </FixtureShell>
    );
  }
  if (
    state === 'no rules yet' ||
    (counts.rules === 0 && state !== 'loading' && state !== 'couldn’t load')
  ) {
    return (
      <>
        {sheet}
        <FixtureShell {...shell} action={action}>
          {({ toolbar }) => (
            <PageWide toolbar={toolbar}>
              <EmptyState
                size="page"
                title={words.empty.title}
                action={
                  viewOnly ? undefined : { label: text.newAlert, onClick: () => setOpen(true) }
                }
                docsLink={{ label: text.docs, href: '#' }}
              >
                {words.empty.text}
              </EmptyState>
            </PageWide>
          )}
        </FixtureShell>
      </>
    );
  }

  const loading = state === 'loading';
  const failed = state === 'couldn’t load' && !retried;
  const quietWeek = state === 'nothing fired';
  const { severity, type } = filters;
  const filtered = severity !== 'all' || type !== 'all';
  const rows = quietWeek
    ? []
    : asked.filter(
        row =>
          (severity === 'all' || row.severity === severity) &&
          (type === 'all' || row.type === type),
      );
  const more = Math.min(step, rows.length - shown);
  const at = loading ? 'loading' : failed ? 'error' : 'populated';

  const panel = (key: 'severity' | 'type', names: readonly string[]) => (
    <FilterPanel
      kind="single"
      label={words.filters[key]}
      options={options(`Any ${key}`, names)}
      empty={words.nothingMatches}
      value={filters[key]}
      onValueChange={value => {
        set({ [key]: value });
        setShown(step);
        setMenuOpen(false);
      }}
    />
  );
  const chip = (key: 'severity' | 'type', names: readonly string[]): FilterChipProps[] =>
    filters[key] === 'all'
      ? []
      : [
          {
            id: key,
            name: words.filters[key],
            value: filters[key],
            onRemove: () => set({ [key]: 'all' }),
            panel: { content: panel(key, names) },
          },
        ];

  return (
    <>
      {sheet}
      <FixtureShell {...shell} action={action}>
        {({ toolbar }) => (
          <PageWide
            toolbar={toolbar}
            head={
              failed ? (
                <PageHead titleKind="name" title={text.name} lede={words.couldntLoad} />
              ) : (
                <PageHead
                  overline={text.name}
                  title={alertHistoryHead(quietWeek ? 0 : counts.fired, counts.firing)}
                  lede={words.lede}
                  docsLink={docsLink}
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
                            date.entry,
                            { type: 'divider' },
                            {
                              id: 'severity',
                              label: words.filters.severity,
                              panel: panel('severity', alertSeverities),
                            },
                            {
                              id: 'type',
                              label: words.filters.type,
                              panel: panel('type', alertTypes),
                            },
                          ]}
                        />
                      ),
                    }}
                    filters={[
                      date.chip,
                      ...chip('severity', alertSeverities),
                      ...chip('type', alertTypes),
                    ]}
                  />
                }
              />
            }
          >
            <DataBlock
              variant="open"
              label={words.chart}
              meta={alertChartMeta(firings.hoursPerBar)}
              state={at}
              labels={dataBlockLabels(words.chart)}
              skeleton="chart"
              onRetry={() => setRetried(true)}
            >
              <TimeSeries {...(quietWeek ? alertFiringsChart('none') : firings.chart)} />
            </DataBlock>
            <TableBlock
              variant="panel"
              state={at}
              loadingRows={8}
              density="comfortable"
              columns={columns}
              rows={rows.slice(0, shown)}
              rowKey={row => row.id}
              rowHref={() => '#'}
              empty={
                filtered
                  ? {
                      message: words.nothingMatches,
                      action: {
                        label: words.clear,
                        onClick: () =>
                          setFilters({ ...noAlertHistoryFilters, range: filters.range }),
                      },
                    }
                  : { message: words.nothingFired }
              }
              tableFooter={
                loading || rows.length === 0
                  ? undefined
                  : {
                      text: words.showing(Math.min(shown, rows.length), rows.length),
                      action:
                        more > 0
                          ? { label: words.loadMore, onClick: () => setShown(shown + more) }
                          : undefined,
                    }
              }
              labels={tableBlockLabels(words.block)}
              onRetry={() => setRetried(true)}
            />
          </PageWide>
        )}
      </FixtureShell>
    </>
  );
}

/**
 * Figma's Screen / Alert history, on Page / Wide, with the target's state log from nectar: every
 * time an alert changed state in the range. The chart counts what fired in each bar by severity,
 * and the table lists the changes, newest first. Severity and Type narrow the table, and a row opens its alert.
 */
export const History = createPreview({
  layout: 'fullscreen',
  controls: defineControls({
    state: { type: 'select', options: states, default: 'default' },
    ...sessionControls,
  }),
  render: ({ state, ...session }) => (
    <Session {...session}>
      <ToastProvider labels={toastLabels}>
        <AlertHistory key={state} state={state} />
      </ToastProvider>
    </Session>
  ),
});
