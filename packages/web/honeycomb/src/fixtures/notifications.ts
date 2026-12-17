import type { FactEntry } from '@graphql-hive/honeycomb-primitives';
import type { ChannelManageProps } from '../components/blocks/notifications/channel-manage';
import type {
  ChannelRow,
  ChannelsBlockLabels,
} from '../components/blocks/notifications/channels-block';
import type {
  DeliveriesBlockLabels,
  DeliveryRow,
} from '../components/blocks/notifications/deliveries-block';
import type { StatGroupEntry } from '../components/blocks/stat-group/stat-group';
import type { TimeSeriesProps } from '../components/data/time-series/time-series';
import { plural } from './labels';
import { settingsOrganization as org } from './settings';

export type ChannelType = 'webhook' | 'slack' | 'discord' | 'teams';
export type ChannelHealth = 'failing' | 'healthy' | 'paused' | 'off' | 'none';

const docs = 'https://the-guild.dev/graphql/hive/docs/management/projects#alerts-and-notifications';
const lede = `Where Hive sends alerts and schema notifications. Every project in ${org} can use a channel, or only the ones you choose.`;
const needsPermission = `permission to change ${org}’s notification channels.`;

/** The wording of the Notification channels pages, their sheet and their dialogs. */
export const channelsText = {
  docs,
  docsLabel: 'How channels work',
  newChannel: 'New channel',
  cantCreate: `Creating one needs ${needsPermission}`,
  cantEdit: `Editing one needs ${needsPermission}`,
  list: {
    title: 'One of 5 channels is failing.',
    lede,
    some: {
      title: 'One of 3 channels is failing.',
      lede: 'Where Hive sends alerts and schema notifications. These are the channels storefront-api can use.',
    },
    failed: { title: 'Notification channels', lede },
  },
  slack: {
    title: 'Slack',
    connected: {
      status: 'Connected',
      description: 'Slack channels post through Hive’s Slack app.',
      action: 'Disconnect',
    },
    notConnected: {
      status: 'Not connected',
      description: 'Connect Slack to add channels that post to it.',
      action: 'Connect Slack',
    },
    disconnect: {
      title: 'Disconnect Slack?',
      body: '#prod-alerts stops getting messages until Slack is connected again. The channel itself is kept.',
      submit: 'Disconnect',
      done: 'Slack disconnected',
    },
    connectedToast: 'Slack connected',
  },
  channel: {
    back: 'Notification channels',
    overline: 'Channel · Webhook',
    edit: 'Edit',
    stats: 'Last 72 hours',
    chart: 'Calls over time',
    about: 'About this channel',
    failed: {
      overline: 'Channel',
      title: 'Notification channel',
      error: 'Couldn’t load this channel',
    },
    errorBody:
      'This error was reported automatically to our technical support team. Error ID: 3f9c21ab',
    retry: 'Retry',
    none: 'Nothing has been sent to this channel lately.',
    delete: {
      title: 'Delete On-call?',
      body: 'This permanently deletes the channel. 3 alerts and 1 schema notification in storefront-api stop reaching it.',
      submit: 'Delete channel',
      done: 'On-call deleted',
    },
    paused: 'On-call paused',
    resumed: 'On-call is sending again',
    tested: { delivered: 'Delivered, 200 OK', failed: 'Failed, 503 Service Unavailable' },
  },
  form: {
    title: 'New channel',
    description: 'Somewhere Hive can send alerts and schema notifications.',
    edit: {
      title: 'Edit On-call',
      description: 'The type can’t change, because the delivery history is kept by it.',
    },
    name: 'Name',
    namePlaceholder: 'On-call',
    nameHelp: 'Shown wherever you pick a channel.',
    type: 'Type',
    typePlaceholder: 'Pick a type',
    types: { webhook: 'Webhook', slack: 'Slack', discord: 'Discord', teams: 'MS Teams' },
    endpoint: 'Endpoint',
    endpointHelp: 'Hive sends a POST with a JSON body.',
    endpointError: 'Start with http:// or https://.',
    endpointPlaceholder: {
      webhook: 'https://example.com/hive',
      discord: 'Discord webhook URL',
      teams: 'MS Teams webhook URL',
    },
    setUp: {
      discord: {
        label: 'Set up a Discord webhook',
        href: 'https://support.discord.com/hc/en-us/articles/228383668',
      },
      teams: {
        label: 'Set up an MS Teams webhook',
        href: 'https://learn.microsoft.com/microsoftteams/platform/webhooks-and-connectors/how-to/add-incoming-webhook',
      },
    },
    slackChannel: 'Slack channel',
    slackHelp: '# for a channel, @ for a person.',
    slackError: 'Start with # for a channel or @ for a person.',
    slackNotConnected: `${org} isn’t connected to Slack yet.`,
    connectSlack: { label: 'Connect Slack', href: '#' },
    test: { test: 'Send a test', sending: 'Sending…' },
    tested: { delivered: 'Delivered, 200 OK', failed: 'Failed, 404 Not Found' },
    projects: 'Projects',
    projectsHelp: 'Whose alerts can use this channel.',
    allProjects: 'All projects',
    more: (first: string, rest: number) => `${first}, ${rest} more`,
    failed: 'Couldn’t create the channel. Nothing was saved. Try again in a moment.',
    saveFailed: 'Couldn’t save the channel. Nothing was changed. Try again in a moment.',
    cancel: 'Cancel',
    create: { submit: 'Create channel', saving: 'Creating…', done: 'Channel created' },
    save: { submit: 'Save', saving: 'Saving…', done: 'Changes saved' },
  },
} as const;

export const channelProjects = [
  { value: 'storefront-api', label: 'storefront-api' },
  { value: 'inventory', label: 'inventory' },
  { value: 'search', label: 'search' },
] as const;

export const channelsBlockLabels: ChannelsBlockLabels = {
  title: 'Channels',
  columns: {
    status: 'Status',
    name: 'Channel',
    type: 'Type',
    sendsTo: 'Sends to',
    projects: 'Projects',
    lastDelivered: 'Last delivered',
    calls: 'Calls, 72 hr',
    failed: 'Failed',
  },
  empty: {
    title: 'No channels yet',
    body: 'Add one to hear about alerts and schema changes outside Hive. Until then, alerts only show here.',
    action: 'New channel',
    docs: 'How channels work',
  },
  error: {
    title: 'Couldn’t load channels.',
    body: channelsText.channel.errorBody,
    retry: 'Retry',
  },
  noAccess:
    'You need the Modify alerts permission on at least one project to see notification channels. An organization admin can add it to your role.',
};

const channel = (
  id: string,
  status: ChannelRow['status'],
  name: string,
  type: string,
  sendsTo: string,
  projects: string,
  lastDelivered: string,
  calls: string,
  failed: string,
): ChannelRow => ({
  id,
  status,
  name,
  type,
  sendsTo,
  projects,
  lastDelivered,
  calls,
  failed,
  href: '#',
});

export const channelRows: readonly ChannelRow[] = [
  channel(
    'on-call',
    { tone: 'danger', label: 'Failing for 26 hr' },
    'On-call',
    'Webhook',
    'hooks.acme.dev',
    'storefront-api',
    '27 hr ago',
    '18',
    '9',
  ),
  channel(
    'prod-alerts',
    { tone: 'success', label: 'Healthy' },
    '#prod-alerts',
    'Slack',
    '#prod-alerts',
    'All projects',
    '14 min ago',
    '41',
    '0',
  ),
  channel(
    'mobile',
    { tone: 'success', label: 'Healthy' },
    'Mobile team',
    'Discord',
    'discord.com',
    'storefront-api, inventory',
    '2 days ago',
    '6',
    '0',
  ),
  channel(
    'platform',
    { tone: 'neutral', label: 'Paused' },
    'Platform',
    'MS Teams',
    'acme.webhook.office.com',
    'inventory',
    '9 Nov',
    '0',
    '0',
  ),
  channel(
    'releases',
    { tone: 'neutral', label: 'No recent calls' },
    'Releases',
    'Discord',
    'discord.com',
    'storefront-api',
    'Never',
    '0',
    '0',
  ),
];

/** What someone limited to storefront-api sees: other projects are counted, not named. */
export const channelRowsForSomeProjects: readonly ChannelRow[] = channelRows
  .slice(0, 3)
  .map(row => (row.id === 'mobile' ? { ...row, projects: 'storefront-api, 1 more' } : row));

type ChannelPage = {
  title: string;
  lede: string;
  status: { tone: 'danger' | 'success' | 'neutral'; label: string };
  stats: readonly StatGroupEntry[];
  /** How the Sending switch reads. */
  sending: boolean;
  sendingDescription: string;
  failing: boolean;
};

const blank = ' ';
const stats = (
  calls: string,
  failed: string,
  share: string,
  success: string,
  failure: string,
): StatGroupEntry[] => [
  { label: 'Calls', value: calls, caption: 'in 72 hours' },
  { label: 'Failed', value: failed, change: share, tone: failed === '0' ? undefined : 'danger' },
  { label: 'Last success', value: success, caption: blank },
  { label: 'Last failure', value: failure, caption: blank },
];

const pauseHelp = 'Turn off to pause. A paused channel receives nothing.';
const lastResponse = 'The last response was 503 Service Unavailable.';

export const channelPages: Record<ChannelHealth, ChannelPage> = {
  failing: {
    title: 'On-call has been failing for 26 hours.',
    lede: `Hive turns a channel off once it has been failing for 48 hours. ${lastResponse}`,
    status: { tone: 'danger', label: 'Failing' },
    stats: stats('18', '9', '50%', '27 hr ago', '14 min ago'),
    sending: true,
    sendingDescription: pauseHelp,
    failing: true,
  },
  healthy: {
    title: 'On-call is healthy.',
    lede: '18 calls in the last 72 hours, all delivered.',
    status: { tone: 'success', label: 'Healthy' },
    stats: stats('18', '0', '0%', '14 min ago', 'Never'),
    sending: true,
    sendingDescription: pauseHelp,
    failing: false,
  },
  paused: {
    title: 'On-call is paused.',
    lede: 'Nadia paused it on 17 Nov. Nothing is sent until it’s turned back on.',
    status: { tone: 'neutral', label: 'Paused' },
    stats: stats('18', '0', '0%', '5 hr ago', 'Never'),
    sending: false,
    sendingDescription: 'Off. Turn on to send again.',
    failing: false,
  },
  off: {
    title: 'Hive turned On-call off.',
    lede: `It had been failing for 48 hours. Nothing is sent until it’s turned back on. ${lastResponse}`,
    status: { tone: 'neutral', label: 'Off' },
    stats: stats('18', '9', '50%', '27 hr ago', '14 min ago'),
    sending: false,
    sendingDescription: 'Off since 18 Nov 21:58. Turn on to send again.',
    failing: true,
  },
  none: {
    title: 'On-call has no recent calls.',
    lede: 'Hive hasn’t sent it anything lately, so there is nothing to judge it by. Send a test to check that it works.',
    status: { tone: 'neutral', label: 'No recent calls' },
    stats: stats('0', '0', '0%', 'Never', 'Never'),
    sending: true,
    sendingDescription: pauseHelp,
    failing: false,
  },
};

export const channelFacts = (
  status: ChannelPage['status'],
  readOnly: boolean,
): readonly FactEntry[] => [
  { label: 'Status', kind: 'status', tone: status.tone, value: status.label },
  { label: 'Type', value: 'Webhook' },
  // Someone who can't change the channel sees only the host: the full URL can be a secret.
  { label: 'Endpoint', value: readOnly ? 'hooks.acme.dev' : 'hooks.acme.dev/hive' },
  { label: 'ID', value: '9f2c…41ab' },
  { label: 'Projects', value: 'storefront-api' },
];

export const channelManageLabels: ChannelManageProps['labels'] = {
  title: 'Manage',
  sending: 'Sending',
  test: 'Send a test',
  testing: 'Sending…',
  delete: 'Delete channel',
};

export const deliveriesBlockLabels = (kind: 'channel' | 'email'): DeliveriesBlockLabels => ({
  title: kind === 'channel' ? 'Deliveries' : 'Emails',
  columns: {
    time: 'Time',
    event: 'Event',
    where: kind === 'channel' ? 'Target' : 'Recipient',
    result: kind === 'channel' ? 'Result' : 'Status',
    duration: 'Duration',
    attempt: 'Attempt',
  },
  details: 'What Hive sent',
  loadMore: 'Load more',
});

const webhookFacts = (event: 'metric_alert' | 'schema_change'): DeliveryRow['facts'] => [
  [
    { label: 'Hive-Request-ID', kind: 'code', value: '9d0e4b7c-51aa-4c0e' },
    { label: 'Hive-Event', kind: 'code', value: event },
    { label: 'Hive-Target-ID', kind: 'code', value: '0f6c1a9e-77d2-4b3c' },
  ],
  [
    { label: 'User-Agent', kind: 'code', value: 'Hive-Webhooks/8.2.0' },
    {
      label: 'Idempotency-Key',
      kind: 'code',
      value: event === 'metric_alert' ? 'c1f0a2d4-metric-9b' : '77be01f3-schema-2c',
    },
  ],
];

const target = 'storefront-api / production';
const unavailable = { tone: 'danger', label: '503 Service Unavailable' } as const;
const ok = (ms: string) => ({
  result: { tone: 'success', label: '200 OK' } as const,
  duration: ms,
});

const call = (
  id: string,
  time: string,
  alert: boolean,
  result: DeliveryRow['result'],
  duration: string,
  attempt?: string,
): DeliveryRow => ({
  id,
  time,
  event: alert ? 'Metric alert' : 'Schema change',
  where: target,
  result,
  duration,
  attempt,
  facts: webhookFacts(alert ? 'metric_alert' : 'schema_change'),
});

const times: readonly [string, boolean][] = [
  ['17 Nov 23:44:38', true],
  ['17 Nov 23:44:12', true],
  ['17 Nov 23:44:02', true],
  ['17 Nov 22:10:03', true],
  ['17 Nov 14:20:41', false],
  ['16 Nov 21:58:10', false],
  ['16 Nov 20:51:44', false],
  ['16 Nov 12:00:02', true],
];

export const failingDeliveries: readonly DeliveryRow[] = [
  call('1', times[0]![0], true, unavailable, '1.2s', '3'),
  call('2', times[1]![0], true, unavailable, '1.1s', '2'),
  call('3', times[2]![0], true, unavailable, '1.1s'),
  call('4', times[3]![0], true, unavailable, '980ms'),
  call('5', times[4]![0], false, { tone: 'danger', label: 'Timed out' }, '30.0s'),
  call('6', times[5]![0], false, unavailable, '1.0s'),
  call('7', times[6]![0], false, ok('212ms').result, '212ms'),
  call('8', times[7]![0], true, ok('190ms').result, '190ms'),
];

export const healthyDeliveries: readonly DeliveryRow[] = times.map(([time, alert], index) =>
  call(String(index + 1), time, alert, ok('204ms').result, '204ms'),
);

const zeros = (length: number) => Array.from({ length }, () => 0);
const at = (length: number, points: Record<number, number>) =>
  zeros(length).map((_, index) => points[index + 1] ?? 0);

const chart = (
  label: string,
  names: readonly [string, string],
  delivered: readonly number[],
  failed: readonly number[],
  xTicks: readonly { at: number; label: string }[],
  point: (index: number) => string,
): TimeSeriesProps => ({
  label,
  kind: 'bars',
  stacked: true,
  series: [
    { label: names[0], color: 'accent', values: delivered },
    { label: names[1], color: 'danger', values: failed },
  ],
  yMax: 8,
  yTicks: [0, 2, 4, 6, 8].map(value => ({ at: value / 8, label: String(value) })),
  xTicks,
  formatPoint: point,
  formatValue: value => String(value),
  height: 272,
  legend: true,
});

const callTicks = [
  { at: 0.07, label: '15 Nov' },
  { at: 0.36, label: '16 Nov' },
  { at: 0.79, label: '17 Nov' },
];
const day = (index: number) =>
  `${15 + Math.floor(index / 8)} Nov, ${String((index % 8) * 3).padStart(2, '0')}:00`;

export const callsCharts = {
  failing: chart(
    'Calls over time',
    ['Delivered', 'Failed'],
    at(24, { 4: 1, 6: 2, 7: 1, 10: 1, 13: 2, 14: 1, 15: 1 }),
    at(24, { 16: 1, 21: 2, 24: 6 }),
    callTicks,
    day,
  ),
  healthy: chart(
    'Calls over time',
    ['Delivered', 'Failed'],
    at(24, { 2: 1, 4: 1, 6: 2, 7: 1, 10: 1, 13: 2, 14: 1, 15: 1, 16: 1, 19: 2, 21: 2, 24: 3 }),
    zeros(24),
    callTicks,
    day,
  ),
};

const emailTickLabels = [
  '21 Nov 18:00',
  '22 Nov 06:00',
  '22 Nov 18:00',
  '23 Nov 06:00',
  '23 Nov 18:00',
  '24 Nov 06:00',
  '24 Nov 14:00',
];

export const emailsChart = chart(
  'Emails over time',
  ['Emails sent', 'Failed'],
  at(24, { 4: 1, 6: 2, 7: 1, 10: 1, 13: 2, 14: 1, 15: 1 }),
  at(24, { 16: 1, 21: 2, 24: 6 }),
  emailTickLabels.map((label, index) => ({ at: (index + 0.5) / 7, label })),
  index =>
    `${21 + Math.floor((index * 3 + 18) / 24)} Nov, ${String((index * 3 + 18) % 24).padStart(2, '0')}:00`,
);

/** The wording of the Email deliveries page. */
export const emailsText = {
  overline: 'Notifications',
  title: 'Email deliveries',
  lede: `Emails Hive sent for ${org} in the last 72 hours. The text of an email is never stored.`,
  stats: 'Last 72 hours',
  chart: 'Emails over time',
  limited:
    'You see invitations only. Other emails need permission to export the audit log, see billing or own the organization.',
  unavailable:
    'Some delivery data can’t be loaded right now. Numbers that are missing show a dash.',
  unavailableLog: 'Delivery history is unavailable right now.',
  none: {
    title: 'No emails in the last 72 hours',
    message: `Emails Hive sends for ${org} show here.`,
  },
  showing: (shown: number, total: number) => `Showing the latest ${shown} of ${total}`,
  noAccess:
    'You need the Manage members, Export audit log or View billing permission to see the emails Hive sent. An organization admin can add one to your role.',
} as const;

const emailStats = (
  sent: string,
  caption: string,
  failed: string,
  share: string | undefined,
  success: string,
  failure: string,
): StatGroupEntry[] => [
  { label: 'Emails sent', value: sent, caption },
  {
    label: 'Failed',
    value: failed,
    change: share,
    caption: share ? undefined : blank,
    tone: share ? 'danger' : undefined,
  },
  { label: 'Last success', value: success, caption: blank },
  { label: 'Last failure', value: failure, caption: blank },
];

export const emailStatItems = {
  all: emailStats('46', 'accepted or refused', '2', '4.3%', '12 min ago', '3 hr ago'),
  limited: emailStats('31', 'accepted or refused', '2', '6.5%', '12 min ago', '3 hr ago'),
  none: emailStats('0', 'none refused', '0', undefined, '9 days ago', 'Never'),
  unavailable: emailStats('-', blank, '-', undefined, '-', '-'),
};

/** What the channel and email pages say around a channel's own names and numbers. */
export const channelWords = {
  blank,
  more: (count: number) => `${count} more`,
  status: {
    failing: { tone: 'danger', label: 'Failing' },
    healthy: { tone: 'success', label: 'Healthy' },
    paused: { tone: 'neutral', label: 'Paused' },
    off: { tone: 'neutral', label: 'Off' },
    none: { tone: 'neutral', label: 'No recent calls' },
  },
  failingFor: (hours: number) => `Failing for ${hours} hr`,
  head: (channels: number, failing: number) => {
    const all = plural(channels, 'channel');
    return failing === 0
      ? channels === 1
        ? 'The one channel is healthy.'
        : `None of ${all} is failing.`
      : failing === 1
        ? `One of ${all} is failing.`
        : `${failing} of ${all} are failing.`;
  },
  page: {
    overline: (type: string) => `Channel · ${type}`,
    lastResponse: (answer: string) => ` The last response was ${answer}.`,
    failing: (name: string, hours: number, lastResponse: string) => ({
      title: `${name} has been failing for ${plural(hours, 'hour')}.`,
      lede: `Hive turns a channel off once it has been failing for 48 hours.${lastResponse}`,
    }),
    healthy: (name: string, calls: number, failed: number) => ({
      title: `${name} is healthy.`,
      lede:
        failed === 0
          ? `${plural(calls, 'call')} in the last 72 hours, all delivered.`
          : `${plural(calls, 'call')} in the last 72 hours, ${failed} failed.`,
    }),
    paused: (name: string, by: string | undefined, day: string) => ({
      title: `${name} is paused.`,
      lede: `${by ?? 'A member'} paused it on ${day}. Nothing is sent until it’s turned back on.`,
    }),
    off: (name: string, lastResponse: string) => ({
      title: `Hive turned ${name} off.`,
      lede: `It had been failing for 48 hours. Nothing is sent until it’s turned back on.${lastResponse}`,
    }),
    none: (name: string) => ({
      title: `${name} has no recent calls.`,
      lede: channelPages.none.lede,
    }),
  },
  stats: {
    calls: 'Calls',
    period: 'in 72 hours',
    failed: 'Failed',
    lastSuccess: 'Last success',
    lastFailure: 'Last failure',
    emails: 'Emails sent',
  },
  facts: {
    status: 'Status',
    type: 'Type',
    slack: 'Slack channel',
    endpoint: 'Endpoint',
    id: 'ID',
    projects: 'Projects',
  },
  sending: {
    on: pauseHelp,
    off: channelPages.paused.sendingDescription,
    offSince: (day: string, time: string) => `Off since ${day} ${time}. Turn on to send again.`,
  },
  series: { delivered: 'Delivered', failed: 'Failed', emails: 'Emails sent' },
  uses: (alerts: number, notifications: number) =>
    `${plural(alerts, 'alert')} and ${plural(notifications, 'schema notification')}`,
  events: {
    METRIC_ALERT: 'Metric alert',
    SCHEMA_CHANGE: 'Schema change',
    CHANNEL_CONFIRMATION: 'Channel confirmation',
    ORGANIZATION_INVITATION: 'Invitation',
    ORGANIZATION_OWNERSHIP_TRANSFER: 'Ownership transfer',
    AUDIT_LOG_EXPORT: 'Audit log export',
    USAGE_RATE_LIMIT_WARNING: 'Usage limit warning',
    USAGE_RATE_LIMIT_EXCEEDED: 'Usage limit reached',
  } as Record<string, string>,
  attemptOf: (attempt: number, most: number) => `${attempt} of ${most}`,
  emailCaptions: { none: 'none refused', some: 'accepted or refused' },
  emailFacts: { subject: 'Subject', event: 'Event', requestId: 'Request ID', jobId: 'Job ID' },
} as const;

const email = (
  id: string,
  time: string,
  event: string,
  who: string,
  failed: boolean,
  duration: string,
  attempt: string | undefined,
  subject: string,
): DeliveryRow => ({
  id,
  time,
  event,
  where: `${who}@example.com`,
  result: failed
    ? { tone: 'danger', label: 'Connection refused' }
    : { tone: 'success', label: '250 OK' },
  duration,
  attempt,
  facts: [
    [
      { label: 'Subject', value: subject },
      { label: 'Event', value: event },
    ],
    [
      { label: 'Request ID', kind: 'code', value: '9d0e4b7c-51aa' },
      { label: 'Job ID', kind: 'code', value: 'job_7f31' },
    ],
  ],
});

const invited = `You have been invited to ${org}`;

export const emailDeliveries: readonly DeliveryRow[] = [
  email('1', '24 Nov 14:08:12', 'Invitation', 'alex', false, '412 ms', undefined, invited),
  email(
    '2',
    '24 Nov 12:31:40',
    'Audit log export',
    'mira',
    false,
    '388 ms',
    undefined,
    'Your audit log export is ready',
  ),
  email('3', '24 Nov 11:02:05', 'Invitation', 'kim', true, '30.0 s', '2 of 5', invited),
  email('4', '24 Nov 11:01:20', 'Invitation', 'kim', true, '30.0 s', '1 of 5', invited),
  email(
    '5',
    '23 Nov 16:44:51',
    'Usage limit warning',
    'billing',
    false,
    '501 ms',
    undefined,
    `${org} is close to its monthly limit`,
  ),
  email(
    '6',
    '23 Nov 09:15:33',
    'Ownership transfer',
    'nadia',
    false,
    '397 ms',
    undefined,
    `Ownership of ${org} is being transferred to you`,
  ),
  email('7', '22 Nov 18:20:09', 'Invitation', 'tomas', false, '440 ms', undefined, invited),
];
