import { useState, type ReactElement } from 'react';
import { createPreview, defineControls, type NavPath } from 'react-foundry';
import {
  Dialog,
  SegmentedControl,
  Text,
  ToastProvider,
  useToast,
} from '@graphql-hive/honeycomb-primitives';
import { DataBlock } from '../../../components/blocks/block/data-block';
import { FactsBlock } from '../../../components/blocks/facts-block/facts-block';
import { ManageBlock } from '../../../components/blocks/manage-block/manage-block';
import { AlertLinks, AlertSendsTo } from '../../../components/blocks/metric-alerts/alert-sends-to';
import { AlertStateBlock } from '../../../components/blocks/metric-alerts/alert-state-block';
import { NoAccessBlock } from '../../../components/blocks/no-access-block/no-access-block';
import { TableBlock } from '../../../components/blocks/table-block/table-block';
import type { AlertState } from '../../../components/data/alert-state-bar/alert-state-bar';
import type { TableColumn } from '../../../components/data/table/table';
import { TimeSeries } from '../../../components/data/time-series/time-series';
import { PageHead } from '../../../components/layouts/page-head/page-head';
import { PageWide } from '../../../components/layouts/page/page';
import { dataBlockLabels, tableBlockLabels, toastLabels } from '../../../fixtures/labels';
import {
  alertHead,
  alertMetricChart,
  alertPages,
  alertPageText,
  alertRanges,
  alertStateNames,
  alertStateTones,
  metricAlertsText,
  type AlertIncident,
  type AlertPageId,
} from '../../../fixtures/metric-alert-pages';
import { nectar, send, Session, sessionControls, useAnswer } from '../../../fixtures/nectar';
import { lastWeek } from '../../../fixtures/queries/format';
import {
  AlertFormOptionsDocument,
  AlertMetricDocument,
  alertPeriod,
  alertResolution,
  AlertRuleDocument,
  AlertRulesDocument,
  alertStateOf,
  alertStatsFilter,
  DeleteMetricAlertRulesDocument,
  toAlertChart,
  toAlertFormOptions,
  toAlertFormValues,
  toAlertInput,
  toAlertPage,
  UpdateMetricAlertRuleDocument,
} from '../../../fixtures/queries/metric-alerts';
import { FixtureShell, useHeldId, useScreenPlace } from '../../fixture-shell';
import { AlertSheet, alertSheetStates } from './alert-sheet';

export const nav: NavPath = 'Screens/Target/Alerts/Alert';

const states = [
  'firing',
  'normal',
  'paused',
  'new',
  'view only',
  'loading',
  'not found',
  'couldn’t load',
  'no access',
] as const;
const kinds = ['latency', 'percent change'] as const;

type Props = {
  state: (typeof states)[number];
  /**
   * Which alert opens: the target's first in the state asked for, on a fixed threshold or on a
   * change against the window before. Where the target has none, it is the one Figma draws.
   */
  kind: (typeof kinds)[number];
  /** Opens on the Delete confirmation. */
  deleting?: boolean;
  /** Opens on the Edit sheet. */
  editing?: boolean;
  editState?: (typeof alertSheetStates)[number];
};

const text = alertPageText;
const frame = { scope: 'target', startOn: { section: 'Metric Alerts', page: 'Rules' } } as const;
// Stands in for the request.
const wait = 700;

const column = (key: keyof AlertIncident, width: number | string): TableColumn<AlertIncident> => ({
  key,
  header: text.incidents.columns[key as keyof typeof text.incidents.columns],
  width,
  font: key === 'happened' ? 'interface' : 'code',
  tone: key === 'firedAt' ? 'primary' : 'secondary',
  align: key === 'firedAt' || key === 'threshold' ? 'end' : 'start',
  value: row => row[key],
});

const columns = [
  column('started', 112),
  column('lasted', 120),
  column('happened', 'minmax(12rem, 1fr)'),
  column('firedAt', 90),
  column('threshold', 120),
];

function Alert({
  state,
  kind,
  deleting: startDeleting = false,
  editing = false,
  editState,
}: Props): ReactElement {
  const toasts = useToast();
  const id: AlertPageId = kind === 'percent change' ? 'traffic-halved' : 'checkout-p95';
  const drawn = alertPages[id];

  const [range, setRange] = useState('7d');

  const { organization, project, target, shell: place } = useScreenPlace('target');
  const shell = { ...frame, ...place };
  const projectReference = { bySelector: { organizationSlug: organization, projectSlug: project } };
  const reference = { bySelector: { ...projectReference.bySelector, targetSlug: target } };
  const period = alertPeriod(range, nectar.now);
  const rules =
    useAnswer(AlertRulesDocument, { target: reference, ...lastWeek(nectar.now) })?.target
      ?.metricAlertRules ?? [];
  // The scene's alert: the first one in the state asked for, of the kind asked for if there is one.
  const wanted = state === 'paused' || state === 'normal' ? state : 'firing';
  const fitting = rules.filter(rule => alertStateOf(rule) === wanted);
  const picked =
    state === 'new'
      ? undefined
      : (fitting.find(
          rule => (rule.thresholdType === 'PERCENTAGE_CHANGE') === (kind === 'percent change'),
        ) ?? fitting[0]);
  const sceneId = useHeldId(
    `${state}/${kind}/${organization}/${project}/${target}`,
    picked?.id,
    rules.map(rule => rule.id),
  );
  const asked = useAnswer(AlertRuleDocument, {
    target: reference,
    id: sceneId ?? '',
    ...period,
  })?.target;
  const rule = asked?.metricAlertRule ?? undefined;
  const live = rule ? toAlertPage(rule, period, nectar.now) : undefined;
  const metric = useAnswer(AlertMetricDocument, {
    target: reference,
    period,
    filter: alertStatsFilter(rule),
    resolution: alertResolution,
  });
  const options = toAlertFormOptions(useAnswer(AlertFormOptionsDocument, { target: reference }));
  const page = live ?? drawn;
  const name = live?.name ?? drawn.name;
  const [retried, setRetried] = useState(false);
  // A percent-change alert is drawn normal. The latency alert is the one that fires.
  const firing = state === 'firing' || state === 'view only' || state === 'couldn’t load';
  const [paused, setPaused] = useState(state === 'paused');
  const checking = live ? live.state !== 'paused' : !paused;
  const [deleting, setDeleting] = useState(startDeleting);
  const [editOpen, setEditOpen] = useState(editing);
  const [busy, setBusy] = useState(false);

  const back = { children: text.back, href: '#' };

  // Also a target nectar doesn't have, as when the shell is in another organization.
  const missing = state === 'not found' || asked === null;
  if (missing || state === 'no access') {
    return (
      <FixtureShell {...shell}>
        {({ toolbar }) => (
          <PageWide
            toolbar={toolbar}
            head={
              missing ? (
                <PageHead
                  back={back}
                  overline={text.overline()}
                  title={text.notFound.title}
                  lede={text.notFound.lede}
                />
              ) : (
                <PageHead titleKind="name" back={back} title={metricAlertsText.name} />
              )
            }
          >
            {state === 'no access' ? (
              <NoAccessBlock
                labels={{ title: metricAlertsText.name, message: metricAlertsText.noAccess }}
              />
            ) : null}
          </PageWide>
        )}
      </FixtureShell>
    );
  }

  const loading = state === 'loading';
  const failed = state === 'couldn’t load' && !retried;
  const fresh = state === 'new' && !live;
  const now: AlertState = live
    ? live.state
    : !checking
      ? 'paused'
      : firing && id === 'checkout-p95'
        ? 'firing'
        : 'normal';
  const at = loading ? 'loading' : failed ? 'error' : 'populated';
  const retry = () => setRetried(true);

  const title = live
    ? alertHead(name, now, live.since)
    : now === 'paused'
      ? text.heads.paused(name)
      : fresh
        ? text.heads.new(name)
        : now === 'firing'
          ? text.heads.firing(name)
          : text.heads.normal(name);
  const lede = failed
    ? text.couldntLoad
    : now === 'paused'
      ? `${text.paused} ${page.fires}`
      : fresh
        ? `${text.created} ${page.fires}`
        : `${page.fires} ${now === 'normal' ? page.lastFired : text.checked}`;

  const incidents: AlertIncident[] = live
    ? live.incidents
    : fresh
      ? []
      : [...(now === 'firing' && drawn.ongoing ? [drawn.ongoing] : []), ...drawn.earlier];
  const segments = live
    ? live.segments
    : fresh
      ? [{ state: 'normal' as const, share: 1 }]
      : now === 'firing'
        ? drawn.week
        : [
            ...drawn.weekNormal,
            ...(now === 'paused' ? [{ state: 'paused' as const, share: 12 }] : []),
          ];
  const liveChart = rule ? toAlertChart(rule, metric, period) : undefined;
  const chart = liveChart ?? alertMetricChart(id);
  // A range past what the plan keeps has no numbers to draw.
  const chartAt = rule && !liveChart && at === 'populated' ? 'error' : at;

  const setCheckingNow = (next: boolean) => {
    const refused = rule
      ? send(UpdateMetricAlertRuleDocument, {
          input: { project: projectReference, ruleId: rule.id, enabled: next },
        })
      : undefined;
    if (refused) {
      toasts.add({ tone: 'danger', title: refused });
      return;
    }
    setPaused(!next);
    toasts.add({
      tone: 'success',
      title: next ? text.manage.resumedToast(name) : text.manage.pausedToast(name),
    });
  };
  const remove = () => {
    if (rule) {
      const refused = send(DeleteMetricAlertRulesDocument, {
        input: { project: projectReference, ruleIds: [rule.id] },
      });
      setDeleting(false);
      if (refused) {
        toasts.add({ tone: 'danger', title: refused });
        return;
      }
      toasts.add({ tone: 'success', title: text.delete.done(name) });
      return;
    }
    setBusy(true);
    window.setTimeout(() => {
      setBusy(false);
      setDeleting(false);
      toasts.add({ tone: 'success', title: text.delete.done(name) });
    }, wait);
  };

  const viewOnly = state === 'view only' || asked?.project.viewerCanModifyAlerts === false;
  const links = [
    { id: 'insights', children: page.links.insights, href: '#' },
    ...(page.links.traces ? [{ id: 'traces', children: page.links.traces, href: '#' }] : []),
  ];

  return (
    <FixtureShell
      {...shell}
      action={{
        label: text.edit,
        onClick: () => setEditOpen(true),
        disabled: viewOnly,
        disabledTitle: viewOnly ? text.viewOnly.title : undefined,
        disabledReason: viewOnly ? text.viewOnly.reason : undefined,
      }}
      secondaryAction={{
        label: text.manage.delete,
        onClick: () => setDeleting(true),
        disabled: viewOnly,
        disabledTitle: viewOnly ? text.viewOnly.title : undefined,
        disabledReason: viewOnly ? text.viewOnly.reason : undefined,
      }}
    >
      {({ toolbar }) => (
        <PageWide
          toolbar={toolbar}
          head={
            <PageHead
              back={back}
              overline={text.overline(loading ? undefined : page.severity)}
              title={title}
              lede={lede}
              loading={loading}
            />
          }
          bar={
            <SegmentedControl
              aria-label={text.range}
              value={range}
              onValueChange={setRange}
              options={alertRanges}
            />
          }
          aside={
            <>
              <FactsBlock
                state={loading ? 'loading' : 'default'}
                facts={[
                  {
                    label: text.factState,
                    value: alertStateNames[now],
                    kind: 'status',
                    tone: alertStateTones[now],
                  },
                  ...page.facts,
                  { label: text.factCreated, value: fresh ? text.you : page.by },
                  { label: text.factChanged, value: fresh ? text.you : page.changed },
                ]}
                labels={{ title: text.about }}
              />
              {loading ? null : (
                <>
                  <AlertSendsTo
                    channels={page.channels}
                    link={{ children: text.channels, href: '#' }}
                    labels={text.sendsTo}
                  />
                  <AlertLinks links={links} labels={{ title: page.more }} />
                  {viewOnly ? null : (
                    <ManageBlock
                      label={text.manage.title}
                      toggle={{
                        label: text.manage.checking,
                        description: checking ? text.manage.on : text.manage.off,
                        checked: checking,
                        onCheckedChange: setCheckingNow,
                      }}
                    />
                  )}
                </>
              )}
            </>
          }
        >
          <AlertStateBlock
            state={at}
            segments={segments}
            legend={
              now === 'paused' ? ['normal', 'pending', 'firing', 'recovering', 'paused'] : undefined
            }
            labels={{
              ...dataBlockLabels(text.state.title),
              ...text.state,
              states: alertStateNames,
            }}
            onRetry={retry}
          />
          <DataBlock
            variant="panel"
            label={loading ? 'Metric' : page.metric.title}
            meta={loading ? undefined : page.metric.meta}
            state={chartAt}
            labels={dataBlockLabels(page.metric.title)}
            skeleton="chart"
            onRetry={retry}
          >
            <TimeSeries {...chart} />
          </DataBlock>
          <TableBlock
            variant="open"
            state={at}
            loadingRows={2}
            columns={columns}
            rows={incidents}
            rowKey={row => row.id}
            count={loading || incidents.length === 0 ? undefined : incidents.length}
            empty={{ message: text.incidents.none }}
            labels={tableBlockLabels(text.incidents.title)}
            onRetry={retry}
          />
          <AlertSheet
            mode="edit"
            open={editOpen}
            onOpenChange={next => (next ? undefined : setEditOpen(false))}
            state={editState}
            alert={id}
            options={rule ? options : undefined}
            values={rule ? toAlertFormValues(rule) : undefined}
            onSend={
              rule
                ? values =>
                    send(UpdateMetricAlertRuleDocument, {
                      input: {
                        ...toAlertInput(values),
                        project: projectReference,
                        ruleId: rule.id,
                      },
                    })
                : undefined
            }
          />
          <Dialog
            open={deleting}
            alert
            onOpenChange={next => (next || busy ? undefined : setDeleting(false))}
            title={text.delete.title(name)}
            actions={[
              {
                label: text.delete.cancel,
                variant: 'secondary',
                disabled: busy,
                onClick: () => setDeleting(false),
              },
              { label: text.delete.submit, variant: 'danger', disabled: busy, onClick: remove },
            ]}
          >
            <Text variant="body-dense" tone="secondary">
              {text.delete.text}
            </Text>
          </Dialog>
        </PageWide>
      )}
    </FixtureShell>
  );
}

type Values = Pick<Props, 'state' | 'kind' | 'editing' | 'editState'> & { deleting: boolean };

function TargetAlert(values: Values): ReactElement {
  return (
    <ToastProvider labels={toastLabels}>
      <Alert {...values} />
    </ToastProvider>
  );
}

/**
 * Figma's Screen / Alert, on Page / Wide with the 301 aside, with one of the target's rules from
 * nectar: its state over the range, the number it watches with its threshold, and its incidents.
 * `state` picks the target's first rule in that state, and Figma's frame where it has none. Pausing,
 * deleting and Edit are sent to nectar. The aside says what the alert is, where
 * it sends and where to read more, and Manage pauses it. Edit opens the three-step sheet and
 * Delete confirms, both from the toolbar.
 */
export const AlertScreen = createPreview({
  layout: 'fullscreen',
  controls: defineControls({
    state: { type: 'select', options: states, default: 'firing' },
    kind: { type: 'radio', options: kinds, default: 'latency' },
    deleting: { type: 'boolean', default: false },
    editing: { type: 'boolean', default: false },
    editState: { type: 'radio', options: alertSheetStates, default: 'default' },
    ...sessionControls,
  }),
  render: ({ state, kind, deleting, editing, editState, ...session }) => (
    <Session {...session}>
      <TargetAlert
        key={`${state} ${kind} ${deleting} ${editing} ${editState}`}
        state={state}
        kind={kind}
        deleting={deleting}
        editing={editing}
        editState={editState}
      />
    </Session>
  ),
});
