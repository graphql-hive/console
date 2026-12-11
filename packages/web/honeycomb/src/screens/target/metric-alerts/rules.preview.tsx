import { useState, type ReactElement } from 'react';
import { createPreview, defineControls, type NavPath } from 'react-foundry';
import { NoAccessBlock } from '../../../components/blocks/no-access-block/no-access-block';
import { TableBlock } from '../../../components/blocks/table-block/table-block';
import { AlertStateBar } from '../../../components/data/alert-state-bar/alert-state-bar';
import type { TableColumn } from '../../../components/data/table/table';
import { ToastProvider } from '../../../components/floating/toast/toast';
import { EmptyState } from '../../../components/layouts/empty-state/empty-state';
import { PageHead } from '../../../components/layouts/page-head/page-head';
import { PageWide } from '../../../components/layouts/page/page';
import { tableBlockLabels, toastLabels } from '../../../fixtures/labels';
import {
  alertRules,
  alertRulesAllNormal,
  alertRulesAtLimit,
  metricAlertsText,
  type AlertRule,
} from '../../../fixtures/metric-alert-pages';
import { FixtureShell, type FixtureLink } from '../../fixture-shell';
import { AlertSheet, alertSheetStates } from './alert-sheet';
import { alertStatus, newAlertAction } from './alerts';

export const nav: NavPath = 'Screens/Target/MetricAlerts/Rules';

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
  /** Where a rule's row goes, by its id. */
  alertLink?: (id: string) => FixtureLink;
  /** Opens on the New alert sheet. With `onSheetClose` the host holds it. */
  sheet?: boolean;
  sheetState?: (typeof alertSheetStates)[number];
  onSheetClose?: () => void;
  /** The new alert opens with this saved filter picked, by its id. */
  filter?: string;
  channelsLink?: FixtureLink;
  onNewAlert?: () => void;
  /** An alert was created, under this name. */
  onCreated?: (name: string) => void;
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

export function AlertRules(props: Props): ReactElement {
  const { state, alertLink, sheet = false, onSheetClose } = props;
  const [retried, setRetried] = useState(false);
  const [opened, setOpened] = useState(sheet);
  const open = onSheetClose ? sheet : opened;
  const onNewAlert = props.onNewAlert ?? (() => setOpened(true));
  const loading = state === 'loading';
  const failed = state === 'couldn’t load' && !retried;
  const rows =
    state === 'all normal'
      ? alertRulesAllNormal
      : state === 'limit reached'
        ? alertRulesAtLimit
        : alertRules;
  const action = newAlertAction(
    state === 'view only' || state === 'limit reached' ? state : undefined,
    onNewAlert,
  );
  const title =
    state === 'all normal' || state === 'limit reached' ? words.heads[state] : words.heads.default;

  if (state === 'no access') {
    return (
      <FixtureShell scope="target" startOn={{ section: 'Metric Alerts', page: 'Rules' }}>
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
        onOpenChange={next => (next ? undefined : onSheetClose ? onSheetClose() : setOpened(false))}
        state={props.sheetState}
        filter={props.filter}
        channelsLink={props.channelsLink}
        onSaved={props.onCreated}
      />
      <FixtureShell
        scope="target"
        startOn={{ section: 'Metric Alerts', page: 'Rules' }}
        action={action}
      >
        {({ toolbar }) =>
          state === 'none yet' ? (
            <PageWide toolbar={toolbar}>
              <EmptyState
                size="page"
                title={words.empty.title}
                action={{ label: text.newAlert, onClick: onNewAlert }}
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
                rowHref={row => alertLink?.(row.id).href ?? '#'}
                rowRender={row => alertLink?.(row.id).render}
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

export function TargetAlertRules(props: Props): ReactElement {
  return (
    <ToastProvider labels={toastLabels}>
      <AlertRules {...props} />
    </ToastProvider>
  );
}

/**
 * Figma's Screen / Alert rules, on Page / Wide: every alert on a target with its state now, what
 * it watches and when it fired over the last 7 days. A row opens the alert. New alert opens the
 * three-step sheet, and is off, with the reason, at the limit of 10 and for someone who can't change alerts.
 */
export const Rules = createPreview({
  layout: 'fullscreen',
  controls: defineControls({
    state: { type: 'select', options: states, default: 'default' },
    sheet: { type: 'boolean', default: false },
    sheetState: { type: 'radio', options: alertSheetStates, default: 'default' },
  }),
  render: values => <TargetAlertRules key={Object.values(values).join('-')} {...values} />,
});
