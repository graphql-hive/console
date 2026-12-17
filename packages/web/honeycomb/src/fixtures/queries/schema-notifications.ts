import { graphql } from '../__generated__';
import type { SchemaNotificationsQuery } from '../__generated__/graphql';
import { timeWords } from '../labels';
import {
  channelNote,
  channelStatus,
  channelTypeNames,
  type ChannelStanding,
  type NotifiedChannel,
} from '../schema-notifications';
import { dateOf, timeAgo } from './format';

/** The channels a project can use, and which of them hear about each target's schema changes. */
export const SchemaNotificationsDocument = graphql(`
  query SchemaNotifications($organizationSlug: String!, $projectSlug: String!) {
    organizationBySlug(organizationSlug: $organizationSlug) {
      id
      projectBySlug(projectSlug: $projectSlug) {
        id
        viewerCanModifyAlerts
        alertChannels {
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
          ... on AlertSlackChannel {
            channel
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
        }
        alerts {
          id
          type
          channel {
            id
          }
          target {
            id
            slug
          }
        }
      }
    }
  }
`);

export const AddSchemaNotificationDocument = graphql(`
  mutation AddSchemaNotification($input: AddAlertInput!) {
    addAlert(input: $input) {
      error {
        message
      }
    }
  }
`);

export const RemoveSchemaNotificationsDocument = graphql(`
  mutation RemoveSchemaNotifications($input: DeleteAlertsInput!) {
    deleteAlerts(input: $input) {
      error {
        message
      }
    }
  }
`);

const hour = 3_600_000;

// Only the host: a full endpoint can be a secret.
const hostOf = (endpoint: string) => {
  try {
    return new URL(endpoint).host;
  } catch {
    return endpoint;
  }
};

type SchemaNotificationsPlace = {
  /** Nectar has no such project. */
  absent: boolean;
  canModify: boolean;
  /** Every channel the project can use. */
  usable: NotifiedChannel[];
  /** The ids of the channels that hear about this target. */
  chosen: string[];
  /** The alert behind each chosen channel, to remove it by. */
  alertOf: Record<string, string>;
};

export function toSchemaNotifications(
  data: SchemaNotificationsQuery | undefined,
  target: string,
  now: Date,
): SchemaNotificationsPlace {
  const project = data?.organizationBySlug?.projectBySlug;
  const alerts = (project?.alerts ?? []).filter(
    alert => alert.type === 'SCHEMA_CHANGE_NOTIFICATIONS' && alert.target.slug === target,
  );
  const usable = (project?.alertChannels ?? []).map((channel): NotifiedChannel => {
    const health = channel.deliveryHealth;
    const standing: ChannelStanding = channel.disabledAt
      ? channel.disabledBy
        ? 'paused'
        : 'off'
      : health?.status === 'FAILING'
        ? 'failing'
        : health?.status === 'HEALTHY'
          ? 'healthy'
          : 'none';
    const since = health?.failingSince ?? undefined;
    const type = channelTypeNames[channel.type] ?? channel.type;
    return {
      id: channel.id,
      status: channelStatus(
        standing,
        since
          ? Math.max(1, Math.round((now.getTime() - new Date(since).getTime()) / hour))
          : undefined,
      ),
      name: channel.name,
      type,
      sendsTo:
        'channel' in channel
          ? channel.channel
          : 'endpoint' in channel
            ? hostOf(channel.endpoint)
            : '',
      lastDelivered: health?.lastSuccessAt ? timeAgo(health.lastSuccessAt, now) : timeWords.never,
      note: channelNote(type, standing, since ? dateOf(since) : undefined),
      failing: standing === 'failing',
    };
  });
  return {
    absent: !project,
    canModify: project?.viewerCanModifyAlerts ?? false,
    usable,
    chosen: usable
      .filter(channel => alerts.some(alert => alert.channel.id === channel.id))
      .map(channel => channel.id),
    alertOf: Object.fromEntries(alerts.map(alert => [alert.channel.id, alert.id])),
  };
}
