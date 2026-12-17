import { useState, type ReactElement } from 'react';
import { createPreview, defineControls, type NavPath } from 'react-foundry';
import { ToastProvider } from '@graphql-hive/honeycomb-primitives';
import { NoAccessBlock } from '../../../components/blocks/no-access-block/no-access-block';
import { TableBlock } from '../../../components/blocks/table-block/table-block';
import { AlertStateBar } from '../../../components/data/alert-state-bar/alert-state-bar';
import type { TableColumn } from '../../../components/data/table/table';
import type { AlertFormValues } from '../../../components/forms/alert-form/alert-form';
import { EmptyState } from '../../../components/layouts/empty-state/empty-state';
import { PageHead } from '../../../components/layouts/page-head/page-head';
import { PageWide } from '../../../components/layouts/page/page';
import { alertFormText } from '../../../fixtures/alert-form';
import { tableBlockLabels, toastLabels } from '../../../fixtures/labels';
import {
  alertRulesAllNormal,
  alertRulesAtLimit,
  alertRulesHead,
  metricAlertsText,
  type AlertRule,
} from '../../../fixtures/metric-alert-pages';
import { nectar, Session, sessionControls, useAnswer } from '../../../fixtures/nectar';
import { lastWeek } from '../../../fixtures/queries/format';
import {
  AddMetricAlertRuleDocument,
  AlertFormOptionsDocument,
  AlertRulesDocument,
  toAlertFormOptions,
  toAlertInput,
  toAlertRules,
} from '../../../fixtures/queries/metric-alerts';
import { FixtureShell, useScreenPlace } from '../../fixture-shell';
import { AlertSheet, alertSheetStates } from './alert-sheet';
import { alertStatus, newAlertAction } from './alerts';

export const nav: NavPath = 'Screens/Target/Alerts/Rules';

const states = [
  'default',
  'all normal',
  'limit reached',
  'view only',
  'none yet',
  'loading',
  'couldn’t load',
  'no access',
] as const;

type Props = {
  state: (typeof states)[number];
  /** Opens on the New alert sheet. */
  sheet?: boolean;
  sheetState?: (typeof alertSheetStates)[number];
};

const text = metricAlertsText;
const words = text.rules;
const docsLink = { href: '#', children: text.docs };

const quiet = (
  key: 'firesWhen' | 'severity' | 'lastFired' | 'sendsTo',
  header: string,
  width: number | string,
): TableColumn<AlertRule> => ({
  key,
  header,
  width,
  font: 'interface',
  tone: 'secondary',
  value: row => row[key],
});

const columns: TableColumn<AlertRule>[] = [
  {
    key: 'state',
    header: 'State',
    kind: 'custom',
    width: 144,
    render: row => alertStatus(row.state, row.since),
  },
  { key: 'name', header: 'Alert', width: 176, font: 'interface', value: row => row.name },
  quiet('firesWhen', 'Fires when', 'minmax(12rem, 1fr)'),
  quiet('severity', 'Severity', 64),
  {
    key: 'week',
    header: 'Last 7 days',
    kind: 'custom',
    width: 150,
    render: row => <AlertStateBar segments={row.week} label={words.week(row)} />,
  },
  quiet('lastFired', 'Last fired', 84),
  quiet('sendsTo', 'Sends to', 108),
  {
    key: 'incidents',
    header: 'Incidents',
    align: 'end',
    width: 72,
    font: 'code',
    tone: 'secondary',
    value: row => String(row.incidents),
  },
];

function AlertRules({ state, sheet = false, sheetState }: Props): ReactElement {
  const { organization, project, target, shell } = useScreenPlace('target');
  const reference = {
    bySelector: { organizationSlug: organization, projectSlug: project, targetSlug: target },
  };
  const data = useAnswer(AlertRulesDocument, { target: reference, ...lastWeek(nectar.now) });
  const options = toAlertFormOptions(useAnswer(AlertFormOptionsDocument, { target: reference }));
  const asked = toAlertRules(data, nectar.now);
  const limit = data?.target?.metricAlertRulesLimit;
  const [retried, setRetried] = useState(false);
  const [open, setOpen] = useState(sheet);
  const loading = state === 'loading';
  const failed = state === 'couldn’t load' && !retried;
  // All normal and Limit reached are Figma's frames. Every other state is the target's own rules.
  const rows =
    state === 'all normal'
      ? alertRulesAllNormal
      : state === 'limit reached'
        ? alertRulesAtLimit
        : asked;
  const viewOnly = state === 'view only' || data?.target?.project.viewerCanModifyAlerts === false;
  const atLimit =
    state === 'limit reached' ||
    (limit !== undefined && asked.length >= limit && state !== 'all normal');
  const action = newAlertAction(
    viewOnly ? 'view only' : atLimit ? 'limit reached' : undefined,
    () => setOpen(true),
  );
  const title =
    state === 'all normal' || state === 'limit reached'
      ? words.heads[state]
      : alertRulesHead(
          rows.filter(row => row.state === 'firing').length,
          rows.length,
          rows.filter(row => row.state === 'paused').length,
        );
  const none = state === 'none yet' || (rows.length === 0 && !loading && !failed);
  const create = (values: AlertFormValues) => {
    const answer = nectar.mutate(AddMetricAlertRuleDocument, {
      input: { ...toAlertInput(values), target: reference },
    });
    return answer.data?.addMetricAlertRule.ok
      ? undefined
      : (answer.errors?.[0]?.message ??
          answer.data?.addMetricAlertRule.error?.message ??
          alertFormText.new.failed(values.name));
  };

  if (state === 'no access') {
    return (
      <FixtureShell scope="target" {...shell} startOn={{ section: 'Metric Alerts', page: 'Rules' }}>
        {({ toolbar }) => (
          <PageWide toolbar={toolbar} head={<PageHead titleKind="name" title={text.name} />}>
            <NoAccessBlock labels={{ title: text.name, message: text.noAccess }} />
          </PageWide>
        )}
      </FixtureShell>
    );
  }

  return (
    <>
      <AlertSheet
        mode="new"
        open={open}
        onOpenChange={next => (next ? undefined : setOpen(false))}
        state={sheetState}
        options={options}
        onSend={create}
      />
      <FixtureShell
        scope="target"
        {...shell}
        startOn={{ section: 'Metric Alerts', page: 'Rules' }}
        action={action}
      >
        {({ toolbar }) =>
          none ? (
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
          ) : (
            <PageWide
              toolbar={toolbar}
              head={
                failed ? (
                  <PageHead titleKind="name" title={text.name} lede={words.couldntLoad} />
                ) : (
                  <PageHead
                    overline={text.name}
                    title={title}
                    lede={words.lede}
                    docsLink={docsLink}
                    loading={loading}
                  />
                )
              }
            >
              <TableBlock
                variant="panel"
                state={loading ? 'loading' : failed ? 'error' : 'populated'}
                loadingRows={8}
                density="comfortable"
                columns={columns}
                rows={rows}
                rowKey={row => row.id}
                rowHref={() => '#'}
                tableFooter={loading ? undefined : { text: words.used(rows.length) }}
                labels={tableBlockLabels(words.block)}
                onRetry={() => setRetried(true)}
              />
            </PageWide>
          )
        }
      </FixtureShell>
    </>
  );
}

function TargetAlertRules(props: Props): ReactElement {
  return (
    <ToastProvider labels={toastLabels}>
      <AlertRules {...props} />
    </ToastProvider>
  );
}

/**
 * Figma's Screen / Alert rules, on Page / Wide, with the target's rules from nectar: every alert
 * with its state now, what it watches and when it fired over the last 7 days. A row opens the alert.
 * New alert opens the three-step sheet and sends the rule to nectar. It is off, with the reason, at
 * the limit of 10 and for someone who can't change alerts. `all normal` and `limit reached` are Figma's frames.
 */
export const Rules = createPreview({
  layout: 'fullscreen',
  controls: defineControls({
    state: { type: 'select', options: states, default: 'default' },
    sheet: { type: 'boolean', default: false },
    sheetState: { type: 'radio', options: alertSheetStates, default: 'default' },
    ...sessionControls,
  }),
  render: ({ state, sheet, sheetState, ...session }) => (
    <Session {...session}>
      <TargetAlertRules
        key={`${state} ${sheet} ${sheetState}`}
        state={state}
        sheet={sheet}
        sheetState={sheetState}
      />
    </Session>
  ),
});
