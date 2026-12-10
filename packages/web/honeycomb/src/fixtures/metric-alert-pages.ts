import type { StatusProps } from '@graphql-hive/honeycomb-primitives';
import type {
  AlertState,
  AlertStateSegment,
} from '../components/data/alert-state-bar/alert-state-bar';
import type { TimeSeriesSeriesProps } from '../components/data/time-series/time-series';
import { valueTicks } from './charts';

type Tone = NonNullable<StatusProps['tone']>;

export const alertStateTones: Record<AlertState, Tone> = {
  normal: 'success',
  pending: 'warning',
  firing: 'danger',
  recovering: 'info',
  paused: 'neutral',
};

export const alertStateNames: Record<AlertState, string> = {
  normal: 'Normal',
  pending: 'Pending',
  firing: 'Firing',
  recovering: 'Recovering',
  paused: 'Paused',
};

export type AlertSeverity = 'Critical' | 'Warning' | 'Info';
export type AlertType = 'Error rate' | 'Latency' | 'Traffic';

export type AlertRule = {
  id: string;
  name: string;
  state: AlertState;
  /** How long it has been in its state: "14 min". */
  since?: string;
  firesWhen: string;
  severity: AlertSeverity;
  /** The last 7 days, oldest first. */
  week: AlertStateSegment[];
  lastFired: string;
  sendsTo: string;
  incidents: number;
};

// Each pair is a state's first letter and how long it lasted, as Figma's bars draw them.
const week = (text: string): AlertStateSegment[] =>
  text.split(' ').map(part => ({
    state: ({ n: 'normal', p: 'pending', f: 'firing', r: 'recovering', x: 'paused' } as const)[
      part[0] as 'n' | 'p' | 'f' | 'r' | 'x'
    ],
    share: Number(part.slice(1)),
  }));

const rule = (
  id: string,
  name: string,
  state: AlertState,
  since: string | undefined,
  firesWhen: string,
  severity: AlertSeverity,
  days: string,
  lastFired: string,
  sendsTo: string,
  incidents: number,
): AlertRule => ({
  id,
  name,
  state,
  since,
  firesWhen,
  severity,
  week: week(days),
  lastFired,
  sendsTo,
  incidents,
});

/** The ten rules of Figma's limit-reached frame. The main frame has eight of them. */
export const alertRulesAtLimit: AlertRule[] = [
  rule(
    'error-rate',
    'Error rate over 2%',
    'firing',
    '14 min',
    'Error rate is above 2% over 5 min',
    'Critical',
    'n33 f3 n38 f6 n57 f3',
    '14 min ago',
    'Slack, Webhook',
    4,
  ),
  rule(
    'checkout-p95',
    'Checkout p95 over 5s',
    'firing',
    '3 hr',
    'p95 latency is above 5s over 15 min',
    'Warning',
    'n69 f3 n68 f4',
    '3 hr ago',
    'Slack, Webhook',
    2,
  ),
  rule(
    'p99',
    'p99 over 15s',
    'pending',
    '6 min',
    'p99 latency is above 15s over 5 min',
    'Warning',
    'n69 f3 n69 p3',
    '4 days ago',
    'Slack',
    3,
  ),
  rule(
    'checkout-errors',
    'Checkout errors over 1%',
    'recovering',
    '3 min',
    'Error rate is above 1% over 5 min',
    'Critical',
    'n74 f4 n58 f3 r3',
    '2 hr ago',
    'Slack, Webhook',
    6,
  ),
  rule(
    'traffic-halved',
    'Traffic halved',
    'normal',
    undefined,
    'Requests fall by 50% in 1 hr',
    'Warning',
    'n73 f3 n70',
    '4 days ago',
    'Slack',
    1,
  ),
  rule(
    'traffic-doubled',
    'Traffic doubled',
    'normal',
    undefined,
    'Requests rise by 100% in 1 hr',
    'Info',
    'n107 f3 n36',
    'Yesterday',
    'Nothing',
    9,
  ),
  rule(
    'cli-p90',
    'Hive CLI p90 over 2s',
    'normal',
    undefined,
    'p90 latency is above 2s over 30 min',
    'Info',
    'n150',
    'Never',
    'Discord',
    0,
  ),
  rule(
    'search-p99',
    'Search p99 over 8s',
    'normal',
    undefined,
    'p99 latency is above 8s over 15 min',
    'Warning',
    'n150',
    'Never',
    'Slack',
    0,
  ),
  rule(
    'requests-low',
    'Requests under 100',
    'normal',
    undefined,
    'Requests are below 100 over 5 min',
    'Critical',
    'n150',
    'Never',
    'Slack, Webhook',
    0,
  ),
  rule(
    'login-errors',
    'Login errors over 5%',
    'paused',
    undefined,
    'Error rate is above 5% over 15 min',
    'Warning',
    'x150',
    '9 Nov',
    'Slack',
    12,
  ),
];

export const alertRules = alertRulesAtLimit.filter(
  row => row.id !== 'search-p99' && row.id !== 'requests-low',
);

// Figma's all-normal frame: nothing has fired for three days.
const quiet: Record<string, string> = {
  'error-rate': '3 days ago',
  'checkout-p95': '5 days ago',
  'checkout-errors': '3 days ago',
};

export const alertRulesAllNormal: AlertRule[] = alertRules.map(row =>
  row.state === 'paused'
    ? row
    : {
        ...row,
        state: 'normal',
        since: undefined,
        lastFired: quiet[row.id] ?? row.lastFired,
        week: row.week.map(part =>
          part.state === 'pending' || part.state === 'recovering'
            ? { ...part, state: 'normal' }
            : part,
        ),
      },
);

export const alertLimit = 10;

export type AlertChange = {
  id: string;
  when: string;
  /** The rule's id. */
  alert: string;
  name: string;
  state: AlertState;
  was: AlertState;
  type: AlertType;
  severity: AlertSeverity;
  value: string;
  threshold: string;
};

const change = (
  when: string,
  alert: string,
  state: AlertState,
  was: AlertState,
  value: string,
): Omit<AlertChange, 'id'> => {
  const of = {
    'checkout-errors': ['Checkout errors over 1%', 'Error rate', 'Critical', 'above 1%'],
    p99: ['p99 over 15s', 'Latency', 'Warning', 'above 15s'],
    'error-rate': ['Error rate over 2%', 'Error rate', 'Critical', 'above 2%'],
    'checkout-p95': ['Checkout p95 over 5s', 'Latency', 'Warning', 'above 5s'],
    'traffic-doubled': ['Traffic doubled', 'Traffic', 'Info', 'rise of 100%'],
  }[alert]!;
  return {
    when,
    alert,
    name: of[0]!,
    state,
    was,
    type: of[1] as AlertType,
    severity: of[2] as AlertSeverity,
    value,
    threshold: of[3]!,
  };
};

// The twelve Figma draws. The values of the first eight are invented: only Traffic's are drawn.
const drawnChanges = [
  change('17 Nov 23:55', 'checkout-errors', 'recovering', 'firing', '0.8%'),
  change('17 Nov 23:52', 'p99', 'pending', 'normal', '15.6s'),
  change('17 Nov 23:44', 'error-rate', 'firing', 'pending', '3.4%'),
  change('17 Nov 23:43', 'error-rate', 'pending', 'normal', '2.3%'),
  change('17 Nov 22:10', 'checkout-errors', 'firing', 'pending', '1.6%'),
  change('17 Nov 22:09', 'checkout-errors', 'pending', 'normal', '1.2%'),
  change('17 Nov 20:30', 'checkout-p95', 'firing', 'pending', '5.4s'),
  change('17 Nov 20:25', 'checkout-p95', 'pending', 'normal', '5.2s'),
  change('16 Nov 13:01', 'traffic-doubled', 'normal', 'recovering', '+38%'),
  change('16 Nov 13:00', 'traffic-doubled', 'recovering', 'firing', '+71%'),
  change('16 Nov 12:00', 'traffic-doubled', 'firing', 'pending', '+118%'),
  change('16 Nov 11:59', 'traffic-doubled', 'pending', 'normal', '+109%'),
];

// Invented, up to the 34 the footer counts.
const olderChanges = [
  ['15 Nov 09:12', 'error-rate', '1.1%', '2.9%'],
  ['14 Nov 16:40', 'checkout-errors', '0.4%', '1.9%'],
  ['13 Nov 22:40', 'checkout-p95', '3.1s', '8.6s'],
  ['13 Nov 08:05', 'p99', '9.8s', '17.2s'],
  ['12 Nov 19:30', 'checkout-errors', '0.6%', '1.4%'],
  ['12 Nov 03:18', 'error-rate', '0.9%', '2.6%'],
].flatMap(([when, alert, after, peak]) => {
  const [day, time] = [when!.slice(0, 6), when!.slice(7)];
  const hour = Number(time.slice(0, 2));
  const at = (minutes: number) =>
    `${day} ${String(hour).padStart(2, '0')}:${String(Number(time.slice(3)) - minutes).padStart(2, '0')}`;
  return [
    change(when!, alert!, 'normal', 'recovering', after!),
    change(at(1), alert!, 'recovering', 'firing', after!),
    change(at(4), alert!, 'firing', 'pending', peak!),
    change(at(5), alert!, 'pending', 'normal', peak!),
  ];
});

export const alertChanges: AlertChange[] = [...drawnChanges, ...olderChanges.slice(0, 22)].map(
  (row, index) => ({ ...row, id: String(index) }),
);

export const alertSeverities: AlertSeverity[] = ['Critical', 'Warning', 'Info'];
export const alertTypes: AlertType[] = ['Error rate', 'Latency', 'Traffic'];

const day = 24 * 60 * 60 * 1000;
const start = Date.UTC(2026, 10, 11);
const dayFormat = new Intl.DateTimeFormat('en-GB', {
  day: 'numeric',
  month: 'short',
  timeZone: 'UTC',
});
const hourFormat = new Intl.DateTimeFormat('en-GB', {
  day: 'numeric',
  month: 'short',
  hour: '2-digit',
  minute: '2-digit',
  timeZone: 'UTC',
});

// Six-hour bars over the week. Where each severity fired is read from Figma's chart.
const fired = (at: Record<number, number>) => Array.from({ length: 28 }, (_, bar) => at[bar] ?? 0);

/** Figma's Series / Alert firings: how often alerts fired in each six hours, by severity. */
export const alertFiringsChart = (data: 'firings' | 'none' = 'firings'): TimeSeriesSeriesProps => ({
  label: 'Alerts fired, 11 to 17 Nov',
  kind: 'bars',
  stacked: true,
  series: [
    {
      label: 'Critical',
      color: 'danger',
      values: fired(data === 'none' ? {} : { 5: 1, 17: 2, 27: 2 }),
    },
    { label: 'Warning', color: 'warning', values: fired(data === 'none' ? {} : { 11: 3, 27: 1 }) },
    { label: 'Info', color: 'info', values: fired(data === 'none' ? {} : { 22: 1 }) },
  ],
  yMax: 4,
  yTicks: valueTicks(4, 1, String),
  xTicks: Array.from({ length: 7 }, (_, index) => ({
    at: index / 7,
    label: dayFormat.format(start + index * day),
  })),
  formatPoint: index => hourFormat.format(start + index * (day / 4)),
  formatValue: String,
});

const docs = 'How metric alerts work';
const rulesLede =
  'A rule watches one number on production and tells a channel when it crosses a threshold, and again when it recovers.';
const historyLede =
  'Every time an alert on production changed state: when it crossed its threshold, fired and recovered.';

export const metricAlertsText = {
  name: 'Metric Alerts',
  docs,
  newAlert: 'New alert',
  noPermission: {
    title: 'You can’t add alerts',
    reason: 'Adding or changing an alert needs the Modify alerts permission on this project.',
  },
  atLimit: {
    title: 'All 10 alerts are used',
    reason: 'A target can have 10 alerts. Delete one to add another.',
  },
  rules: {
    lede: rulesLede,
    heads: {
      default: 'Two of 8 alerts are firing. One has been for 3 hours.',
      'all normal': 'All 7 running alerts are normal. One is paused.',
      'limit reached': 'Two of 10 alerts are firing. One has been for 3 hours.',
    },
    block: 'Rules',
    used: (count: number) =>
      `${count} of ${alertLimit} alerts used${count >= alertLimit ? '. Delete one to add another.' : ''}`,
    week: (row: AlertRule) =>
      row.state === 'paused'
        ? 'Paused'
        : row.incidents === 0
          ? 'Normal for the last 7 days'
          : `${row.week.filter(part => part.state === 'firing').length} stretches of firing in the last 7 days`,
    empty: { title: 'No alerts yet', text: rulesLede },
    couldntLoad: 'The alerts on this target couldn’t load.',
  },
  history: {
    lede: historyLede,
    heads: {
      default: 'Alerts fired 10 times this week. Two are firing now.',
      'nothing fired': 'No alert fired this week.',
    },
    chart: 'Alerts fired',
    chartMeta: '6 hours per bar',
    block: 'History',
    nothingFired: 'Nothing changed state in the last 7 days.',
    nothingMatches: 'No changes match these filters.',
    clear: 'Clear filters',
    showing: (shown: number, total: number) => `Showing ${shown} of ${total} changes`,
    loadMore: 'Load more',
    empty: {
      title: 'No alerts yet',
      text: 'Once this target has an alert, every time it changes state shows up here.',
    },
    couldntLoad: 'This target’s alert history couldn’t load.',
    filters: { severity: 'Severity', type: 'Type' },
  },
  noAccess:
    'Seeing alerts needs the Modify alerts permission on this project. An admin can add it to your role.',
};
