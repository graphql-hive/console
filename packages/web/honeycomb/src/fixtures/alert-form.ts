import type { AlertMessageProps } from '../components/blocks/metric-alerts/alert-message';
import type { AlertChannel } from '../components/blocks/metric-alerts/alert-sends-to';
import type { TimeSeriesSeriesProps } from '../components/data/time-series/time-series';
import { latencyChart, requestsChart } from './insights-charts';
import { alertLimit, alertPageText, type AlertPageId } from './metric-alert-pages';

export const alertFormMetrics = [
  { value: 'requests', label: 'Requests' },
  { value: 'error-rate', label: 'Error rate' },
  { value: 'p75', label: 'p75 latency' },
  { value: 'p90', label: 'p90 latency' },
  { value: 'p95', label: 'p95 latency' },
  { value: 'p99', label: 'p99 latency' },
];

/** All operations, then the saved filters by their ids. */
export const alertFormFilters = [
  { value: 'all', label: 'All operations' },
  { value: 'checkout', label: 'Checkout' },
  { value: 'mobile', label: 'Mobile' },
  { value: 'admin-errors', label: 'Admin app errors' },
  { value: 'slow', label: 'Slow operations' },
  { value: 'deprecated', label: 'Deprecated fields' },
];

export const alertFormDirections = [
  { value: 'above', label: 'Goes above' },
  { value: 'below', label: 'Drops below' },
  { value: 'rises', label: 'Rises by' },
  { value: 'falls', label: 'Falls by' },
];

// The windows the API takes, in minutes.
export const alertFormWindows = [
  { value: '1', label: '1 min' },
  { value: '2', label: '2 min' },
  { value: '3', label: '3 min' },
  { value: '5', label: '5 min' },
  { value: '15', label: '15 min' },
  { value: '30', label: '30 min' },
  { value: '60', label: '1 hour' },
  { value: '360', label: '6 hours' },
  { value: '1440', label: '1 day' },
  { value: '4320', label: '3 days' },
  { value: '10080', label: '7 days' },
];

export const alertFormSeverities = [
  { value: 'info', label: 'Info' },
  { value: 'warning', label: 'Warning' },
  { value: 'critical', label: 'Critical' },
];

export const alertFormRanges = [
  { value: '1h', label: '1h' },
  { value: '6h', label: '6h' },
  { value: '24h', label: '24h' },
  { value: '7d', label: '7d' },
  { value: '30d', label: '30d' },
];

export const alertFormChannels: AlertChannel[] = [
  { id: 'prod-alerts', name: '#prod-alerts', kind: 'Slack' },
  { id: 'on-call', name: 'On-call', kind: 'Webhook, failing since 16 Nov' },
  { id: 'mobile-team', name: 'Mobile team', kind: 'Discord' },
];

export type AlertFormValues = {
  metric: string;
  on: string;
  direction: string;
  value: string;
  window: string;
  hold: string;
  channels: string[];
  name: string;
  severity: AlertMessageProps['severity'];
};

const checkout: AlertFormValues = {
  metric: 'p95',
  on: 'checkout',
  direction: 'above',
  value: '5000',
  window: '15',
  hold: '5 min',
  channels: ['prod-alerts', 'on-call'],
  name: 'Checkout p95 over 5s',
  severity: 'warning',
};

/** What the form opens on: the two new alerts Figma draws, and the two alerts it draws a page for. */
export const alertFormStart: Record<'latency' | 'percent change' | AlertPageId, AlertFormValues> = {
  latency: checkout,
  'percent change': {
    ...checkout,
    metric: 'requests',
    on: 'all',
    direction: 'rises',
    value: '50',
    window: '60',
    name: 'Traffic rose by half',
  },
  'checkout-p95': checkout,
  'traffic-halved': {
    ...checkout,
    metric: 'requests',
    on: 'all',
    direction: 'falls',
    value: '50',
    window: '60',
    hold: '0 min',
    channels: ['prod-alerts'],
    name: 'Traffic halved',
  },
};

export const alertFormText = {
  back: alertPageText.back,
  overline: 'Metric alerts',
  new: {
    title: 'New alert',
    lede: 'Watch one number on this target, and choose who hears about it.',
    submit: 'Create alert',
    done: (name: string) => `Created “${name}”`,
    failed: (name: string) => `“${name}” couldn’t be created. Try again.`,
  },
  edit: {
    title: (name: string) => `Edit ${name}`,
    lede: 'Changes apply from the next check. An open incident keeps the threshold it fired at.',
    submit: 'Save',
    done: (name: string) => `Saved “${name}”`,
    failed: (name: string) => `“${name}” couldn’t be saved. Try again.`,
  },
  cancel: 'Cancel',
  limit: {
    title: `All ${alertLimit} alerts are used.`,
    lede: `A target can have ${alertLimit} alerts. Delete one to add another.`,
  },
  couldntLoad: 'The alert form couldn’t load.',
  retry: 'Retry',
  watch: {
    title: 'What to watch',
    metric: 'Metric',
    metricHelp: 'Requests, error rate, or p75 to p99 latency.',
    on: 'On',
    onHelp: 'All operations, or a shared saved filter.',
  },
  fires: {
    title: 'When it fires',
    direction: 'When it',
    values: {
      latency: 'Value, in ms',
      'error-rate': 'Value, in %',
      requests: 'Value, in requests',
      change: 'Value, in %',
    },
    window: 'Over',
    hold: 'For at least',
    holdHelp: '0 fires on the second check in a row.',
    over100: 'Can’t be over 100%.',
    notANumber: 'Enter a number.',
    history: (days: number) => `Needs ${days} days of history.`,
  },
  hears: {
    title: 'Who hears about it',
    note: 'With none ticked, the alert only shows in Hive.',
    empty:
      'graphql-hive has no notification channels to use yet. You can create the alert now and add one later. Until then it only shows in Hive.',
    link: 'Notification channels',
  },
  naming: { title: 'Name and severity', name: 'Name', severity: 'Severity' },
  range: 'Range',
  message: {
    title: 'What they’ll get',
    kind: 'Channel type',
    kinds: [
      { value: 'slack', label: 'Slack' },
      { value: 'webhook', label: 'Webhook' },
    ],
    link: 'View alert in Hive',
    where: 'production in graphql-hive',
    payload: 'POST',
  },
};

const text = alertFormText;

export type AlertFormKind = keyof typeof text.fires.values;

const labelOf = (options: readonly { value: string; label: string }[], value: string) =>
  options.find(option => option.value === value)?.label ?? value;

const changes = (values: AlertFormValues) =>
  values.direction === 'rises' || values.direction === 'falls';

/** Which of Figma's AlertCondition kinds the form is on. */
export const alertFormKind = (values: AlertFormValues): AlertFormKind =>
  changes(values)
    ? 'change'
    : values.metric === 'requests' || values.metric === 'error-rate'
      ? values.metric
      : 'latency';

// How far back the fixture target's numbers go. A change needs the window twice.
const historyDays = 9;

export const alertFormErrors = (values: AlertFormValues): { value?: string; window?: string } => {
  const kind = alertFormKind(values);
  const typed = values.value.trim();
  const number = Number(typed);
  const days = (Number(values.window) * 2) / 1440;
  return {
    value:
      typed === ''
        ? undefined
        : Number.isNaN(number) || number < 0
          ? text.fires.notANumber
          : (kind === 'change' || kind === 'error-rate') && number > 100
            ? text.fires.over100
            : undefined,
    window: kind === 'change' && days > historyDays ? text.fires.history(days) : undefined,
  };
};

/** Whether the form can be sent as it is. */
export const alertFormValid = (values: AlertFormValues): boolean => {
  const errors = alertFormErrors(values);
  return values.value.trim() !== '' && values.name.trim() !== '' && !errors.value && !errors.window;
};

const trim = (value: number) => String(Math.round(value * 10) / 10);
const milliseconds = (value: number) =>
  value >= 1000 ? `${trim(value / 1000)}s` : `${Math.round(value)}ms`;
const compact = (value: number) =>
  value >= 1_000_000
    ? `${trim(value / 1_000_000)}M`
    : value >= 1000
      ? `${trim(value / 1000)}K`
      : String(Math.round(value));

const amount = (values: AlertFormValues, value: number) => {
  const kind = alertFormKind(values);
  return kind === 'latency' || (kind === 'change' && values.metric.startsWith('p'))
    ? milliseconds(value)
    : kind === 'error-rate' || (kind === 'change' && values.metric === 'error-rate')
      ? `${trim(value)}%`
      : compact(value);
};

// "the hour before", "the 15 min before".
const before = (window: string) => {
  const label = labelOf(alertFormWindows, window);
  return `the ${label.startsWith('1 ') ? label.slice(2).replace('min', 'minute') : label} before`;
};

/** The window's help line for a rise or a fall: "Against the hour before." */
export const alertFormWindowHelp = (values: AlertFormValues): string | undefined =>
  changes(values) ? `Against ${before(values.window)}.` : undefined;

const subject = (values: AlertFormValues) =>
  values.metric === 'requests'
    ? changes(values)
      ? 'traffic'
      : 'requests'
    : values.metric === 'error-rate'
      ? 'error rate'
      : values.metric;

/** The name the form suggests until one is typed: "Checkout p95 over 5s". */
export const alertFormName = (values: AlertFormValues): string => {
  const number = Number(values.value) || 0;
  const what = subject(values);
  const half = values.metric === 'requests' && number === 50;
  const rest =
    values.direction === 'rises'
      ? half
        ? `${what} rose by half`
        : `${what} rose by ${trim(number)}%`
      : values.direction === 'falls'
        ? half
          ? `${what} halved`
          : `${what} fell by ${trim(number)}%`
        : `${what} ${values.direction === 'above' ? 'over' : 'under'} ${amount(values, number)}`;
  const name = values.on === 'all' ? rest : `${labelOf(alertFormFilters, values.on)} ${rest}`;
  return name.startsWith('p') && values.on === 'all'
    ? name
    : name.charAt(0).toUpperCase() + name.slice(1);
};

// What the number reads when the message is sent, as Figma draws it: a little past the value.
const past = 1.08;
const samples: Record<string, number> = { requests: 29_800, 'error-rate': 2.2 };

/** The message a channel gets when the alert fires. */
export const alertFormMessage = (
  values: AlertFormValues,
): Pick<AlertMessageProps, 'severity' | 'title' | 'lines'> => {
  const number = Number(values.value) || 0;
  const metric = labelOf(alertFormMetrics, values.metric);
  const type =
    values.metric === 'requests'
      ? 'Traffic'
      : values.metric === 'error-rate'
        ? 'Error rate'
        : 'Latency';
  const detail = changes(values)
    ? `${metric}: ${amount(values, samples[values.metric] ?? 5400)}, ${
        values.direction === 'rises' ? 'up' : 'down'
      } ${trim(number + 8)}% on ${before(values.window)}`
    : values.direction === 'above'
      ? `${metric}: ${amount(values, number * past)}, above ${amount(values, number)}`
      : `${metric}: ${amount(values, number * (2 - past))}, below ${amount(values, number)}`;
  return {
    severity: values.severity,
    title: `${values.name} is firing`,
    lines: [
      `${type}, ${labelOf(alertFormSeverities, values.severity)}`,
      detail,
      text.message.where,
    ],
  };
};

/** The same message as a webhook gets it. The fields are invented. */
export const alertFormPayload = (values: AlertFormValues): string[] => {
  const { title, lines } = alertFormMessage(values);
  return JSON.stringify(
    {
      alert: values.name,
      state: 'firing',
      severity: values.severity,
      summary: title,
      detail: lines[1],
      target: 'graphql-hive/production',
    },
    null,
    2,
  ).split('\n');
};

/** The chart beside the form: the number the alert would watch, with its value as a line. */
export const alertFormChart = (
  values: AlertFormValues,
): { title: string; chart: TimeSeriesSeriesProps } => {
  const number = Number(values.value) || 0;
  const title = `${labelOf(alertFormMetrics, values.metric)} on ${
    values.on === 'all' ? 'all operations' : labelOf(alertFormFilters, values.on)
  }`;
  if (!values.metric.startsWith('p')) {
    // An error rate has no chart of its own in the fixtures: it shows the requests and the failed.
    const chart = requestsChart();
    const line = values.metric === 'requests' && !changes(values) && number <= (chart.yMax ?? 0);
    return {
      title,
      chart: line
        ? {
            ...chart,
            notes: undefined,
            threshold: {
              value: number,
              label: alertPageText.threshold(compact(number)),
              labelIn: 'legend',
            },
          }
        : chart,
    };
  }
  const chart = latencyChart({ view: 'line' }) as TimeSeriesSeriesProps;
  return {
    title,
    chart: {
      ...chart,
      label: `${title}, 11 to 17 Nov`,
      series: chart.series
        .filter(entry => entry.label === values.metric || entry.label === 'p99')
        .map(entry =>
          entry.label === values.metric ? entry : { ...entry, color: 'muted' as const },
        ),
      notes: undefined,
      threshold:
        changes(values) || number > (chart.yMax ?? 0)
          ? undefined
          : {
              value: number,
              label: alertPageText.threshold(milliseconds(number)),
              labelIn: 'legend',
            },
    },
  };
};
