import type { StatusProps } from '@graphql-hive/honeycomb-primitives';
import type {
  AlertState,
  AlertStateSegment,
} from '../components/data/alert-state-bar/alert-state-bar';
import type { TimeSeriesSeriesProps } from '../components/data/time-series/time-series';
import { valueTicks } from './charts';
import { latencyChart, requestsChart } from './insights-charts';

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

export type AlertIncident = {
  id: string;
  started: string;
  lasted: string;
  happened: string;
  firedAt: string;
  threshold: string;
};

export const alertRanges = [
  { value: '1h', label: '1 hour' },
  { value: '6h', label: '6 hours' },
  { value: '24h', label: '24 hours' },
  { value: '7d', label: '7 days' },
  { value: '30d', label: '30 days' },
];

const facts = (
  watches: string,
  on: string,
  window: string,
  firesWhen: string,
  staysOver: string,
) => [
  { label: 'Watches', value: watches },
  { label: 'On', value: on },
  { label: 'Window', value: window },
  { label: 'Fires when', value: firesWhen },
  { label: 'Stays over for', value: staysOver },
  { label: 'Severity', value: 'Warning' },
];

const earlier: AlertIncident = {
  id: 'earlier',
  started: '13 Nov 19:48',
  lasted: '2 hr 52 min',
  happened: 'Pending for 5 min, firing for 2 hr 47 min, recovering for 5 min',
  // Invented: the frame's value couldn't be read.
  firedAt: '8.6s',
  threshold: 'above 5s',
};

const checkoutChannels = [
  { id: 'prod-alerts', name: '#prod-alerts', kind: 'Slack' },
  { id: 'on-call', name: 'On-call', kind: 'Webhook, failing since 16 Nov' },
];

/** The alerts Figma draws a page for: a latency alert on a saved filter, and a percent change. */
export const alertPages = {
  'checkout-p95': {
    name: 'Checkout p95 over 5s',
    severity: 'Warning',
    fires: 'It fires when p95 latency is above 5s over 15 minutes, for the saved filter Checkout.',
    lastFired: 'It last fired 4 days ago.',
    metric: { title: 'p95 latency', meta: 'for the saved filter Checkout' },
    facts: facts('p95 latency', 'Checkout', '15 min', 'above 5s', '5 min'),
    by: 'Nadia, 3 Oct',
    changed: 'Nadia, 12 Nov',
    // The widths of Figma's bar: one incident on 13 Nov, and one that is still open.
    week: week('n359 p3 f15 r3 n489 p3 f19'),
    weekNormal: week('n359 p3 f15 r3 n511'),
    ongoing: {
      id: 'ongoing',
      started: '17 Nov 20:30',
      lasted: '3 hr, ongoing',
      happened: 'Pending for 5 min, then firing',
      firedAt: '5.4s',
      threshold: 'above 5s',
    } satisfies AlertIncident,
    earlier: [earlier],
    channels: checkoutChannels,
    more: 'More from Checkout',
    links: { insights: 'Checkout in Insights', traces: 'Traces over 5s' },
    filter: 'checkout',
  },
  'traffic-halved': {
    name: 'Traffic halved',
    severity: 'Warning',
    fires: 'It fires when requests fall by 50% against the hour before, on every operation.',
    lastFired: 'It last fired 4 days ago.',
    metric: { title: 'Requests', meta: 'on every operation' },
    facts: facts('Requests', 'Every operation', '1 hour', 'falls by 50%', '0 min'),
    by: 'Nadia, 3 Oct',
    changed: 'Nadia, 12 Nov',
    week: week('n430 p2 f8 r2 n449'),
    weekNormal: week('n430 p2 f8 r2 n449'),
    ongoing: undefined,
    earlier: [
      {
        id: 'earlier',
        started: '13 Nov 14:02',
        lasted: '1 hr 12 min',
        happened: 'Pending for 1 min, firing for 1 hr 10 min, recovering for 1 min',
        firedAt: '−62%',
        threshold: 'fall of 50%',
      },
    ] satisfies AlertIncident[],
    channels: checkoutChannels.slice(0, 1),
    more: 'More',
    links: { insights: 'Requests in Insights', traces: undefined },
    filter: undefined,
  },
};

export type AlertPageId = keyof typeof alertPages;

export const alertPageText = {
  back: 'Metric alerts',
  overline: (severity?: string) => (severity ? `Metric alert · ${severity}` : 'Metric alert'),
  edit: 'Edit',
  heads: {
    firing: (name: string) => `${name} has been firing for 3 hours.`,
    normal: (name: string) => `${name} is normal.`,
    paused: (name: string) => `${name} is paused.`,
    new: (name: string) => `${name} hasn’t fired yet.`,
  },
  checked: 'Hive checks it every minute.',
  paused: 'It isn’t checked and sends nothing until it’s turned back on.',
  created: 'Created 4 minutes ago.',
  couldntLoad: 'This alert’s numbers couldn’t load.',
  notFound: {
    title: 'This alert can’t be found.',
    lede: 'It may have been deleted, or the link may be for another target.',
  },
  range: 'Range',
  state: {
    title: 'State',
    bar: 'When this alert was normal, pending, firing and recovering over the range',
  },
  threshold: (value: string) => `Alert threshold · ${value}`,
  incidents: {
    title: 'Incidents',
    none: 'No incidents yet.',
    columns: {
      started: 'Started',
      lasted: 'Lasted',
      happened: 'What happened',
      firedAt: 'Fired at',
      threshold: 'Threshold',
    },
  },
  about: 'About this alert',
  factState: 'State',
  factCreated: 'Created',
  factChanged: 'Changed',
  you: 'You, 4 min ago',
  sendsTo: { title: 'Sends to', none: 'Nothing. It only shows in Hive.' },
  channels: 'Notification channels',
  manage: {
    title: 'Manage',
    checking: 'Checking',
    on: 'Turn off to pause. A paused alert isn’t checked and sends nothing.',
    off: 'Off. Turn on to check it again.',
    delete: 'Delete',
    pausedToast: (name: string) => `Paused “${name}”`,
    resumedToast: (name: string) => `Checking “${name}” again`,
  },
  delete: {
    title: (name: string) => `Delete “${name}”?`,
    text: 'It stops being checked and its incidents are removed from the history. This can’t be undone.',
    submit: 'Delete alert',
    cancel: 'Cancel',
    done: (name: string) => `Deleted “${name}”`,
  },
  viewOnly: {
    title: 'You can’t edit this alert',
    reason: metricAlertsText.noPermission.reason,
  },
};

/** The chart on an alert's page: what it watches over the week, with its threshold as a line. */
export const alertMetricChart = (id: AlertPageId): TimeSeriesSeriesProps => {
  if (id === 'traffic-halved') {
    return requestsChart();
  }
  const chart = latencyChart({ view: 'line' }) as TimeSeriesSeriesProps;
  return {
    ...chart,
    label: 'p95 and p99 latency for the saved filter Checkout, 11 to 17 Nov',
    series: chart.series
      .filter(entry => entry.label === 'p95' || entry.label === 'p99')
      .map(entry => (entry.label === 'p99' ? { ...entry, color: 'muted' as const } : entry)),
    threshold: { value: 5000, label: alertPageText.threshold('5s'), labelIn: 'legend' },
    notes: [
      {
        at: 34,
        value: 17_200,
        title: '13 Nov 21:00 · p95 8.6s, p99 17.2s',
        detail: '7ff8_CLI_SchemaCheckMutation',
      },
    ],
  };
};

/** What a rule watches and when it fires, as the API holds it. */
export type AlertCondition = {
  type: 'ERROR_RATE' | 'LATENCY' | 'TRAFFIC';
  metric?: string | null;
  /** A rise or a fall against the window before, in percent. */
  change: boolean;
  direction: 'ABOVE' | 'BELOW';
  value: number;
  windowMinutes: number;
};

export const alertSeverityNames: Record<'CRITICAL' | 'WARNING' | 'INFO', AlertSeverity> = {
  CRITICAL: 'Critical',
  WARNING: 'Warning',
  INFO: 'Info',
};

export const alertTypeNames: Record<AlertCondition['type'], AlertType> = {
  ERROR_RATE: 'Error rate',
  LATENCY: 'Latency',
  TRAFFIC: 'Traffic',
};

export const alertChannelKindNames: Record<string, string> = {
  SLACK: 'Slack',
  WEBHOOK: 'Webhook',
  DISCORD: 'Discord',
  MSTEAMS_WEBHOOK: 'Microsoft Teams',
};

const rounded = (value: number) => String(Math.round(value * 10) / 10);
const counted = (value: number) =>
  value >= 1_000_000
    ? `${rounded(value / 1_000_000)}M`
    : value >= 1000
      ? `${rounded(value / 1000)}K`
      : String(Math.round(value));
const many = (count: number, one: string) => `${count} ${one}${count === 1 ? '' : 's'}`;
const numbers = ['No', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine'];
const spelled = (count: number) => numbers[count] ?? String(count);

/** A number a rule read or compares with, in its unit: "5s", "2%", "29.8K". */
export const alertAmount = (rule: Pick<AlertCondition, 'type' | 'change'>, value: number) =>
  rule.change
    ? `${rounded(Math.abs(value))}%`
    : rule.type === 'LATENCY'
      ? value >= 1000
        ? `${rounded(value / 1000)}s`
        : `${Math.round(value)}ms`
      : rule.type === 'ERROR_RATE'
        ? `${rounded(value)}%`
        : counted(value);

/** What a rule read when it changed state. A change says which way: "+38%". */
export const alertReading = (rule: Pick<AlertCondition, 'type' | 'change'>, value: number) =>
  rule.change ? `${value < 0 ? '−' : '+'}${rounded(Math.abs(value))}%` : alertAmount(rule, value);

/** "5 min", "1 hr", "3 days": a rule's window or how long something lasted, to the nearest unit. */
export const alertMinutes = (minutes: number) =>
  minutes >= 2880
    ? many(Math.round(minutes / 1440), 'day')
    : minutes >= 60 && minutes % 60 === 0
      ? `${minutes / 60} hr`
      : minutes >= 60
        ? `${Math.floor(minutes / 60)} hr ${minutes % 60} min`
        : `${Math.max(0, Math.round(minutes))} min`;

const subject = (rule: AlertCondition) =>
  rule.type === 'LATENCY'
    ? `${(rule.metric ?? 'avg').toLowerCase()} latency`
    : rule.type === 'ERROR_RATE'
      ? 'Error rate'
      : 'Requests';

/** A rule's condition in words: "p95 latency is above 5s over 15 min". */
export const alertFiresWhen = (rule: AlertCondition) => {
  const several = rule.type === 'TRAFFIC';
  const amount = alertAmount(rule, rule.value);
  const window = alertMinutes(rule.windowMinutes);
  return rule.change
    ? `${subject(rule)} ${rule.direction === 'ABOVE' ? 'rise' : 'fall'}${several ? '' : 's'} by ${amount} in ${window}`
    : `${subject(rule)} ${several ? 'are' : 'is'} ${rule.direction === 'ABOVE' ? 'above' : 'below'} ${amount} over ${window}`;
};

/** A rule's threshold in words: "above 5s", "fall of 50%". */
export const alertThreshold = (rule: AlertCondition) =>
  rule.change
    ? `${rule.direction === 'ABOVE' ? 'rise' : 'fall'} of ${alertAmount(rule, rule.value)}`
    : `${rule.direction === 'ABOVE' ? 'above' : 'below'} ${alertAmount(rule, rule.value)}`;

/** The head of Alert rules for what the rules are doing now. */
export const alertRulesHead = (firing: number, total: number, paused: number) =>
  total === 0
    ? 'No alerts yet.'
    : firing > 0
      ? `${spelled(firing)} of ${many(total, 'alert')} ${firing === 1 ? 'is' : 'are'} firing.`
      : paused > 0
        ? `All ${many(total - paused, 'running alert')} are normal. ${spelled(paused)} ${paused === 1 ? 'is' : 'are'} paused.`
        : `All ${many(total, 'alert')} are normal.`;

/** The head of Alert history for the range. */
export const alertHistoryHead = (fired: number, firing: number) =>
  fired === 0
    ? 'No alert fired in this range.'
    : `Alerts fired ${many(fired, 'time')} in this range. ${
        firing === 0
          ? 'None is firing now.'
          : `${spelled(firing)} ${firing === 1 ? 'is' : 'are'} firing now.`
      }`;

/** Under the Alerts fired chart: how long each bar covers. */
export const alertChartMeta = (hours: number) =>
  hours >= 1
    ? `${many(Math.round(hours), 'hour')} per bar`
    : `${Math.round(hours * 60)} min per bar`;

/** The head of an alert's page for its state now, and how long it has been in it. */
export const alertHead = (name: string, state: AlertState, since?: string) =>
  state === 'normal' || state === 'paused'
    ? alertPageText.heads[state](name)
    : `${name} has been ${alertStateNames[state].toLowerCase()}${since ? ` for ${since}` : ''}.`;

/** The lede's first sentence on an alert's page: "It fires when ..., for the saved filter Checkout." */
export const alertFires = (rule: AlertCondition, filter?: string) => {
  const when = alertFiresWhen(rule);
  return `It fires when ${when.charAt(0).toLowerCase()}${when.slice(1)}, ${
    filter ? `for the saved filter ${filter}` : 'on every operation'
  }.`;
};

export const alertLastFired = (ago?: string) =>
  ago ? `It last fired ${ago}.` : 'It hasn’t fired yet.';

export const alertOn = (filter?: string) => filter ?? 'Every operation';
export const alertMetricMeta = (filter?: string) =>
  filter ? `for the saved filter ${filter}` : 'on every operation';
export const alertMetricTitle = (rule: AlertCondition) => subject(rule);
export const alertMore = (filter?: string) => (filter ? `More from ${filter}` : 'More');
export const alertInsightsLink = (rule: AlertCondition, filter?: string) =>
  filter ? `${filter} in Insights` : `${subject(rule)} in Insights`;
export const alertTracesLink = (rule: AlertCondition) =>
  rule.type === 'LATENCY' && !rule.change && rule.direction === 'ABOVE'
    ? `Traces over ${alertAmount(rule, rule.value)}`
    : undefined;

/** What an incident went through: "Pending for 5 min, firing for 2 hr 47 min, recovering for 5 min". */
export const alertHappened = (
  parts: readonly { state: AlertState; minutes: number }[],
  ongoing: boolean,
) => {
  const told = parts.map((part, index) =>
    ongoing && index === parts.length - 1
      ? `${index === 0 ? '' : 'then '}${alertStateNames[part.state].toLowerCase()}`
      : `${alertStateNames[part.state].toLowerCase()} for ${alertMinutes(part.minutes)}`,
  );
  const text = told.join(', ');
  return text.charAt(0).toUpperCase() + text.slice(1);
};

export const alertLasted = (minutes: number, ongoing: boolean) =>
  ongoing ? `${alertMinutes(minutes)}, ongoing` : alertMinutes(minutes);

/** Who made or changed an alert, and when: "Mira, 3 Oct". */
export const alertBy = (who: string | undefined, day: string) => (who ? `${who}, ${day}` : day);

export const alertStaysOver = (minutes: number) => `${minutes} min`;

/** The chart's name for assistive technology, over the range. */
export const alertChartLabel = (what: string, from: string, to: string) =>
  `${what}, ${from} to ${to}`;

/** The facts in About this alert, from the rule itself. */
export const alertFacts = (
  rule: AlertCondition,
  severity: AlertSeverity,
  staysOverMinutes: number,
  filter?: string,
) => [
  { label: 'Watches', value: subject(rule) },
  { label: 'On', value: alertOn(filter) },
  { label: 'Window', value: alertMinutes(rule.windowMinutes) },
  { label: 'Fires when', value: alertThreshold(rule) },
  { label: 'Stays over for', value: alertStaysOver(staysOverMinutes) },
  { label: 'Severity', value: severity },
];

/** When something happened, as the tables of Metric alerts write it: "17 Nov 20:30". */
export const alertWhen = (day: string, time: string) => `${day} ${time}`;

export const alertNeverFired = 'Never';
export const alertSendsNothing = 'Nothing';
