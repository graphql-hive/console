import type { FactEntry } from '@graphql-hive/honeycomb-primitives';
import { graphql } from '../__generated__';
import type {
  EmailDeliveriesQuery,
  NotificationChannelQuery,
  NotificationChannelsQuery,
  NotificationsAccessQuery,
} from '../__generated__/graphql';
import type { ChannelRow } from '../../components/blocks/notifications/channels-block';
import type { DeliveryRow } from '../../components/blocks/notifications/deliveries-block';
import type { StatGroupEntry } from '../../components/blocks/stat-group/stat-group';
import type { TimeSeriesProps } from '../../components/data/time-series/time-series';
import { channelsText, type ChannelHealth, type ChannelType } from '../notifications';
import { dateOf, timeAgo, timeOf } from './format';

/** What the viewer may do with notifications, asked apart because the lists refuse who may not. */
export const NotificationsAccessDocument = graphql(`
  query NotificationsAccess($organizationSlug: String!) {
    organizationBySlug(organizationSlug: $organizationSlug) {
      id
      viewerCanCreateNotificationChannels
      viewerCanModifySlackIntegration
      hasSlackIntegration
      viewerCanSeeEmailDeliveries
      viewerEmailDeliveryVisibility {
        isLimited
      }
      projects {
        edges {
          node {
            id
            slug
            targets {
              edges {
                node {
                  id
                  slug
                }
              }
            }
          }
        }
      }
    }
  }
`);

/** The organization's channels the viewer has a reason to see, with 72 hours of calls. */
export const NotificationChannelsDocument = graphql(`
  query NotificationChannels($organizationSlug: String!, $period: DateRangeInput!) {
    organizationBySlug(organizationSlug: $organizationSlug) {
      id
      notificationChannels {
        id
        sendsTo
        allProjects
        hiddenProjectsCount
        projects {
          id
          slug
        }
        channel {
          id
          name
          type
          disabledAt
          disabledBy {
            id
          }
          deliveryHealth {
            status
            failingSince
            lastSuccessAt
          }
          deliveryStats(period: $period) {
            totalDeliveries
            totalFailures
          }
        }
      }
    }
  }
`);

/** One channel with its calls over time and its latest deliveries. */
export const NotificationChannelDocument = graphql(`
  query NotificationChannel(
    $organizationSlug: String!
    $channelId: ID!
    $period: DateRangeInput!
    $resolution: Int!
  ) {
    organizationBySlug(organizationSlug: $organizationSlug) {
      id
      notificationChannel(id: $channelId) {
        id
        sendsTo
        allProjects
        hiddenProjectsCount
        metricAlertRulesCount
        schemaNotificationsCount
        viewerCanModify
        projects {
          id
          slug
        }
        channel {
          id
          name
          type
          disabledAt
          disabledBy {
            id
            displayName
          }
          ... on AlertWebhookChannel {
            endpoint
          }
          ... on TeamsWebhookChannel {
            endpoint
          }
          ... on DiscordWebhookChannel {
            endpoint
          }
          ... on AlertSlackChannel {
            slackChannel: channel
          }
          deliveryHealth {
            status
            failingSince
            lastSuccessAt
            lastFailureAt
            lastStatusCode
            lastStatusText
          }
          deliveryStats(period: $period) {
            totalDeliveries
            totalFailures
            deliveriesOverTime(resolution: $resolution) {
              date
              value
            }
            failuresOverTime(resolution: $resolution) {
              date
              value
            }
          }
          deliveryLog(period: $period, limit: 50) {
            timestamp
            event
            destination
            ok
            statusCode
            statusText
            durationMs
            attempt
            maxAttempts
            metadata
          }
        }
      }
    }
  }
`);

/** The emails Hive sent for the organization, of the kinds the viewer may see. */
export const EmailDeliveriesDocument = graphql(`
  query EmailDeliveries(
    $organizationSlug: String!
    $period: DateRangeInput!
    $resolution: Int!
    $limit: Int!
  ) {
    organizationBySlug(organizationSlug: $organizationSlug) {
      id
      emailDeliveryHealth {
        lastSuccessAt
        lastFailureAt
      }
      emailDeliveryStats(period: $period) {
        totalDeliveries
        totalFailures
        deliveriesOverTime(resolution: $resolution) {
          date
          value
        }
        failuresOverTime(resolution: $resolution) {
          date
          value
        }
      }
      emailDeliveryLog(period: $period, limit: $limit) {
        timestamp
        event
        destination
        ok
        statusCode
        statusText
        durationMs
        attempt
        maxAttempts
        metadata
      }
    }
  }
`);

export const CreateNotificationChannelDocument = graphql(`
  mutation CreateNotificationChannel($input: CreateNotificationChannelInput!) {
    createNotificationChannel(input: $input) {
      error {
        message
        inputErrors {
          name
          slackChannel
          webhookEndpoint
        }
      }
    }
  }
`);

export const DeleteNotificationChannelDocument = graphql(`
  mutation DeleteNotificationChannel($input: DeleteNotificationChannelInput!) {
    deleteNotificationChannel(input: $input) {
      error {
        message
      }
    }
  }
`);

export const PauseChannelDocument = graphql(`
  mutation PauseChannel($input: DisableAlertChannelInput!) {
    disableAlertChannel(input: $input) {
      error {
        message
      }
    }
  }
`);

export const ResumeChannelDocument = graphql(`
  mutation ResumeChannel($input: EnableAlertChannelInput!) {
    enableAlertChannel(input: $input) {
      error {
        message
      }
    }
  }
`);

export const TestChannelDocument = graphql(`
  mutation TestChannel($input: TestDeliveryChannelInput!) {
    testDeliveryChannel(input: $input) {
      error {
        message
      }
    }
  }
`);

export const UpdateChannelDocument = graphql(`
  mutation UpdateChannel($input: UpdateAlertChannelInput!) {
    updateAlertChannel(input: $input) {
      error {
        message
        inputErrors {
          name
          slackChannel
          webhookEndpoint
        }
      }
    }
  }
`);

export const UpdateChannelProjectsDocument = graphql(`
  mutation UpdateChannelProjects($input: UpdateNotificationChannelProjectsInput!) {
    updateNotificationChannelProjects(input: $input) {
      error {
        message
      }
    }
  }
`);

// The same mutation Settings sends, under a name of its own: operation names are unique.
export const DisconnectChannelsSlackDocument = graphql(`
  mutation DisconnectChannelsSlack($input: OrganizationSelectorInput!) {
    deleteSlackIntegration(input: $input) {
      organization {
        id
        hasSlackIntegration
      }
    }
  }
`);

const hour = 3_600_000;

/** The 72 hours the Notifications pages look back over, in 24 bars. */
export const recently = (now: Date) => ({
  period: { from: new Date(now.getTime() - 72 * hour).toISOString(), to: now.toISOString() },
  resolution: 24,
});

const types: Record<string, ChannelType> = {
  WEBHOOK: 'webhook',
  SLACK: 'slack',
  DISCORD: 'discord',
  MSTEAMS_WEBHOOK: 'teams',
};
const typeLabel = (type: string) => channelsText.form.types[types[type] ?? 'webhook'];
const ago = (moment: string | null | undefined, now: Date) =>
  moment ? timeAgo(moment, now) : 'Never';
const plural = (count: number, one: string) => `${count} ${one}${count === 1 ? '' : 's'}`;
const hoursSince = (moment: string, now: Date) =>
  Math.max(1, Math.round((now.getTime() - new Date(moment).getTime()) / hour));

type Health = {
  status: string;
  failingSince?: string | null;
} | null;
type Off = { disabledAt?: string | null; disabledBy?: { id: string } | null };

/** Where a channel stands: turned off by a member or by Hive comes before what its calls say. */
const healthOf = (channel: Off & { deliveryHealth?: Health }): ChannelHealth =>
  channel.disabledAt
    ? channel.disabledBy
      ? 'paused'
      : 'off'
    : channel.deliveryHealth?.status === 'FAILING'
      ? 'failing'
      : channel.deliveryHealth?.status === 'HEALTHY'
        ? 'healthy'
        : 'none';

type Projects = {
  allProjects: boolean;
  hiddenProjectsCount: number;
  projects: readonly { slug: string }[];
};

/** "All projects", "storefront-api, search", "storefront-api, 1 more" for what the viewer can't see. */
const projectsOf = (channel: Projects) =>
  channel.allProjects
    ? channelsText.form.allProjects
    : [
        ...channel.projects.map(project => project.slug),
        ...(channel.hiddenProjectsCount > 0 ? [`${channel.hiddenProjectsCount} more`] : []),
      ].join(', ');

const rowStatus = {
  healthy: { tone: 'success', label: 'Healthy' },
  paused: { tone: 'neutral', label: 'Paused' },
  off: { tone: 'neutral', label: 'Off' },
  none: { tone: 'neutral', label: 'No recent calls' },
} as const;

/** The channels as the Channels block lists them. */
export const toChannelRows = (
  data: NotificationChannelsQuery | undefined,
  now: Date,
): ChannelRow[] =>
  (data?.organizationBySlug?.notificationChannels ?? []).map(entry => {
    const { channel } = entry;
    const health = healthOf(channel);
    const since = channel.deliveryHealth?.failingSince;
    return {
      id: entry.id,
      status:
        health === 'failing'
          ? {
              tone: 'danger',
              label: since ? `Failing for ${hoursSince(since, now)} hr` : 'Failing',
            }
          : rowStatus[health],
      name: channel.name,
      type: typeLabel(channel.type),
      sendsTo: entry.sendsTo,
      projects: projectsOf(entry),
      lastDelivered: ago(channel.deliveryHealth?.lastSuccessAt, now),
      calls: String(channel.deliveryStats?.totalDeliveries ?? 0),
      failed: String(channel.deliveryStats?.totalFailures ?? 0),
      href: '#',
    };
  });

/** Each channel's id with where it stands, so a screen can open one that is failing, or paused. */
export const toChannelHealths = (data: NotificationChannelsQuery | undefined) =>
  (data?.organizationBySlug?.notificationChannels ?? []).map(entry => ({
    id: entry.id,
    health: healthOf(entry.channel),
  }));

/** The organization's projects as the channel form offers them. */
export const toProjectOptions = (data: NotificationsAccessQuery | undefined) =>
  (data?.organizationBySlug?.projects.edges ?? []).map(({ node }) => ({
    value: node.id,
    label: node.slug,
  }));

const apiTypes = {
  webhook: 'WEBHOOK',
  slack: 'SLACK',
  discord: 'DISCORD',
  teams: 'MSTEAMS_WEBHOOK',
} as const;

/** Where a channel posts, as the API takes it: a Slack channel or an endpoint. */
export const destinationInput = (type: ChannelType, destination: string) =>
  type === 'slack' ? { slack: { channel: destination } } : { webhook: { endpoint: destination } };

/** A filled-in channel form as the API's input for a new channel. No project means all of them. */
export const newChannelInput = (
  organizationSlug: string,
  name: string,
  channel: { type: ChannelType; destination: string; projects: readonly string[] },
) => ({
  organization: { bySelector: { organizationSlug } },
  name,
  type: apiTypes[channel.type],
  projectIds: channel.projects.length > 0 ? [...channel.projects] : null,
  ...destinationInput(channel.type, channel.destination),
});

/** The head of the Channels page: how many channels there are and how many of them are failing. */
export function channelsHead(rows: readonly ChannelRow[]): string {
  const failing = rows.filter(row => row.status.tone === 'danger').length;
  const all = plural(rows.length, 'channel');
  return failing === 0
    ? rows.length === 1
      ? 'The one channel is healthy.'
      : `None of ${all} is failing.`
    : failing === 1
      ? `One of ${all} is failing.`
      : `${failing} of ${all} are failing.`;
}

const blank = ' ';
const share = (failed: number, all: number) =>
  `${all === 0 ? 0 : Math.round((failed / all) * 100)}%`;

type Buckets = readonly { date: string; value: number }[];

/** Figma's Calls over time and Emails over time: delivered and failed, stacked, over 72 hours. */
function overTime(
  label: string,
  names: readonly [string, string],
  all: Buckets,
  failures: Buckets,
): TimeSeriesProps {
  const failed = all.map((_, index) => failures[index]?.value ?? 0);
  const delivered = all.map((bucket, index) => Math.max(0, bucket.value - failed[index]!));
  const top = Math.max(4, ...all.map(bucket => bucket.value));
  const yMax = Math.ceil(top / 4) * 4;
  const days = all.flatMap((bucket, index) =>
    index === 0 || dateOf(bucket.date) !== dateOf(all[index - 1]!.date)
      ? [{ at: (index + 0.5) / all.length, label: dateOf(bucket.date) }]
      : [],
  );
  return {
    label,
    kind: 'bars',
    stacked: true,
    series: [
      { label: names[0], color: 'accent', values: delivered },
      { label: names[1], color: 'danger', values: failed },
    ],
    yMax,
    yTicks: [0, 1, 2, 3, 4].map(step => ({ at: step / 4, label: String((yMax / 4) * step) })),
    xTicks: days,
    formatPoint: index => {
      const bucket = all[index];
      return bucket ? `${dateOf(bucket.date)}, ${timeOf(bucket.date)}` : '';
    },
    formatValue: value => String(value),
    height: 272,
    legend: true,
  };
}

type Attempt = NonNullable<
  NonNullable<EmailDeliveriesQuery['organizationBySlug']>['emailDeliveryLog']
>[number];

const events: Record<string, string> = {
  METRIC_ALERT: 'Metric alert',
  SCHEMA_CHANGE: 'Schema change',
  CHANNEL_CONFIRMATION: 'Channel confirmation',
  ORGANIZATION_INVITATION: 'Invitation',
  ORGANIZATION_OWNERSHIP_TRANSFER: 'Ownership transfer',
  AUDIT_LOG_EXPORT: 'Audit log export',
  USAGE_RATE_LIMIT_WARNING: 'Usage limit warning',
  USAGE_RATE_LIMIT_EXCEEDED: 'Usage limit reached',
};

const seconds = new Intl.DateTimeFormat('en-GB', {
  hour: '2-digit',
  minute: '2-digit',
  second: '2-digit',
  timeZone: 'UTC',
});
const stamp = (moment: string) => `${dateOf(moment)} ${seconds.format(new Date(moment))}`;
const durationOf = (ms: number) => (ms >= 1000 ? `${(ms / 1000).toFixed(1)}s` : `${ms}ms`);
const resultOf = (attempt: Attempt): DeliveryRow['result'] => ({
  tone: attempt.ok ? 'success' : 'danger',
  label: [attempt.statusCode, attempt.statusText].filter(part => part != null).join(' '),
});

const text = (value: unknown): string => (typeof value === 'string' ? value : '');

// What Hive sent with a call, under the names it was sent with: headers, or Slack's metadata.
const headers = [
  ['Hive-Request-ID', 'hive_request_id'],
  ['Hive-Event', 'event_type'],
  ['Hive-Target-ID', 'hive_target_id'],
  ['Hive-Schema-ID', 'hive_schema_id'],
  ['User-Agent', 'user_agent'],
  ['Idempotency-Key', 'idempotency_key'],
] as const;

function callFacts(metadata: Record<string, unknown>): DeliveryRow['facts'] {
  const sent = headers.flatMap(([header, key]): FactEntry[] => {
    const value = text(metadata[header]) || text(metadata[key]);
    return value ? [{ label: header in metadata ? header : key, kind: 'code', value }] : [];
  });
  const half = Math.ceil(sent.length / 2);
  return [sent.slice(0, half), sent.slice(half)];
}

type Places = NonNullable<NotificationsAccessQuery['organizationBySlug']>['projects'];

/** "storefront-api / production" for a target's id, from the organization's places. */
const targetNames = (places: Places | undefined) =>
  new Map(
    (places?.edges ?? []).flatMap(({ node: project }) =>
      project.targets.edges.map(
        ({ node: target }) => [target.id, `${project.slug} / ${target.slug}`] as const,
      ),
    ),
  );

const attemptOf = (attempt: Attempt, of: boolean) =>
  attempt.attempt <= 1 && attempt.ok
    ? undefined
    : attempt.attempt <= 1 && !of
      ? undefined
      : of
        ? `${attempt.attempt} of ${attempt.maxAttempts}`
        : String(attempt.attempt);

type ChannelNode = NonNullable<
  NonNullable<NotificationChannelQuery['organizationBySlug']>['notificationChannel']
>;

export type ChannelPage = {
  id: string;
  name: string;
  health: ChannelHealth;
  overline: string;
  title: string;
  lede: string;
  stats: StatGroupEntry[];
  facts: FactEntry[];
  sending: boolean;
  sendingDescription: string;
  chart?: TimeSeriesProps;
  deliveries: DeliveryRow[];
  canModify: boolean;
  /** What deleting it takes away, for the dialog. */
  uses: string;
  type: ChannelType;
  /** Where it posts in full, for who may change it. Empty for who may not. */
  destination: string;
  /** The projects that can use it: ids for the form, and a slug to address it by. Empty ids mean all. */
  projectIds: string[];
  projectSlug?: string;
};

const pauseHelp = 'Turn off to pause. A paused channel receives nothing.';
const statusFact = {
  failing: { tone: 'danger', label: 'Failing' },
  healthy: rowStatus.healthy,
  paused: rowStatus.paused,
  off: rowStatus.off,
  none: rowStatus.none,
} as const;

/** One channel as its page draws it. `readOnly` shows it to someone who can't change it. */
export function toChannelPage(
  data: NotificationChannelQuery | undefined,
  places: Places | undefined,
  now: Date,
  readOnly = false,
): ChannelPage | undefined {
  const entry: ChannelNode | null | undefined = data?.organizationBySlug?.notificationChannel;
  if (!entry) {
    return undefined;
  }
  const { channel } = entry;
  const { name } = channel;
  const health = healthOf(channel);
  const stats = channel.deliveryStats;
  const calls = stats?.totalDeliveries ?? 0;
  const failed = stats?.totalFailures ?? 0;
  const last = channel.deliveryHealth;
  const answered = [last?.lastStatusCode, last?.lastStatusText].filter(part => part != null);
  const lastResponse = answered.length > 0 ? ` The last response was ${answered.join(' ')}.` : '';
  const since = last?.failingSince;
  const off = channel.disabledAt ? `${dateOf(channel.disabledAt)}` : '';
  const canModify = entry.viewerCanModify && !readOnly;
  const full =
    'endpoint' in channel
      ? channel.endpoint
      : 'slackChannel' in channel
        ? channel.slackChannel
        : '';
  const targets = targetNames(places);
  const wording = {
    failing: {
      title: `${name} has been failing for ${plural(since ? hoursSince(since, now) : 1, 'hour')}.`,
      lede: `Hive turns a channel off once it has been failing for 48 hours.${lastResponse}`,
    },
    healthy: {
      title: `${name} is healthy.`,
      lede:
        failed === 0
          ? `${plural(calls, 'call')} in the last 72 hours, all delivered.`
          : `${plural(calls, 'call')} in the last 72 hours, ${failed} failed.`,
    },
    paused: {
      title: `${name} is paused.`,
      lede: `${channel.disabledBy?.displayName.split(' ')[0] ?? 'A member'} paused it on ${off}. Nothing is sent until it’s turned back on.`,
    },
    off: {
      title: `Hive turned ${name} off.`,
      lede: `It had been failing for 48 hours. Nothing is sent until it’s turned back on.${lastResponse}`,
    },
    none: {
      title: `${name} has no recent calls.`,
      lede: 'Hive hasn’t sent it anything lately, so there is nothing to judge it by. Send a test to check that it works.',
    },
  }[health];
  const log = channel.deliveryLog ?? [];
  return {
    id: entry.id,
    name,
    health,
    overline: `Channel · ${typeLabel(channel.type)}`,
    ...wording,
    stats: [
      { label: 'Calls', value: String(calls), caption: 'in 72 hours' },
      {
        label: 'Failed',
        value: String(failed),
        change: share(failed, calls),
        tone: failed === 0 ? undefined : 'danger',
      },
      { label: 'Last success', value: ago(last?.lastSuccessAt, now), caption: blank },
      { label: 'Last failure', value: ago(last?.lastFailureAt, now), caption: blank },
    ],
    facts: [
      {
        label: 'Status',
        kind: 'status',
        tone: statusFact[health].tone,
        value: statusFact[health].label,
      },
      { label: 'Type', value: typeLabel(channel.type) },
      // Someone who can't change the channel sees only the host: the full URL can be a secret.
      {
        label: channel.type === 'SLACK' ? 'Slack channel' : 'Endpoint',
        value: canModify ? full.replace(/^https?:\/\//, '') : entry.sendsTo,
      },
      { label: 'ID', value: `${entry.id.slice(0, 4)}…${entry.id.slice(-4)}` },
      { label: 'Projects', value: projectsOf(entry) },
    ],
    sending: !channel.disabledAt,
    sendingDescription: channel.disabledAt
      ? health === 'off'
        ? `Off since ${off} ${timeOf(channel.disabledAt)}. Turn on to send again.`
        : 'Off. Turn on to send again.'
      : pauseHelp,
    chart:
      stats && calls > 0
        ? overTime(
            channelsText.channel.chart,
            ['Delivered', 'Failed'],
            stats.deliveriesOverTime,
            stats.failuresOverTime,
          )
        : undefined,
    deliveries: log.map((attempt, index) => {
      const metadata = attempt.metadata as Record<string, unknown>;
      const target = text(metadata['Hive-Target-ID']) || text(metadata.hive_target_id);
      return {
        id: String(index + 1),
        time: stamp(attempt.timestamp),
        event: events[attempt.event] ?? attempt.event,
        where: targets.get(target) ?? '',
        result: resultOf(attempt),
        duration: durationOf(attempt.durationMs),
        attempt: attemptOf(attempt, false),
        facts: callFacts(metadata),
      };
    }),
    canModify,
    type: types[channel.type] ?? 'webhook',
    destination: canModify ? full : '',
    projectIds: entry.allProjects ? [] : entry.projects.map(project => project.id),
    projectSlug: entry.projects[0]?.slug,
    uses: `${plural(entry.metricAlertRulesCount, 'alert')} and ${plural(entry.schemaNotificationsCount, 'schema notification')}`,
  };
}

export type EmailsPage = {
  stats: StatGroupEntry[];
  chart?: TimeSeriesProps;
  deliveries: DeliveryRow[];
  total: number;
};

/** The emails Hive sent in the last 72 hours, as the Email deliveries page draws them. */
export function toEmailsPage(data: EmailDeliveriesQuery | undefined, now: Date): EmailsPage {
  const organization = data?.organizationBySlug;
  const stats = organization?.emailDeliveryStats;
  const sent = stats?.totalDeliveries ?? 0;
  const failed = stats?.totalFailures ?? 0;
  const health = organization?.emailDeliveryHealth;
  return {
    stats: [
      {
        label: 'Emails sent',
        value: String(sent),
        caption: failed === 0 ? 'none refused' : 'accepted or refused',
      },
      {
        label: 'Failed',
        value: String(failed),
        change: failed === 0 ? undefined : share(failed, sent),
        caption: failed === 0 ? blank : undefined,
        tone: failed === 0 ? undefined : 'danger',
      },
      { label: 'Last success', value: ago(health?.lastSuccessAt, now), caption: blank },
      { label: 'Last failure', value: ago(health?.lastFailureAt, now), caption: blank },
    ],
    chart:
      stats && sent > 0
        ? overTime(
            'Emails over time',
            ['Emails sent', 'Failed'],
            stats.deliveriesOverTime,
            stats.failuresOverTime,
          )
        : undefined,
    deliveries: (organization?.emailDeliveryLog ?? []).map((attempt, index) => {
      const metadata = attempt.metadata as Record<string, unknown>;
      const event = events[attempt.event] ?? attempt.event;
      return {
        id: String(index + 1),
        time: stamp(attempt.timestamp),
        event,
        where: attempt.destination,
        result: resultOf(attempt),
        duration: durationOf(attempt.durationMs),
        attempt: attemptOf(attempt, true),
        facts: [
          [
            { label: 'Subject', value: text(metadata.subject) },
            { label: 'Event', value: event },
          ],
          [
            { label: 'Request ID', kind: 'code', value: text(metadata.hive_request_id) },
            { label: 'Job ID', kind: 'code', value: text(metadata.job_id) },
          ],
        ],
      };
    }),
    total: sent,
  };
}
