import type { Resolvers } from '../__generated__/types';
import { allowed, can } from '../answer/can';
import { projectBy, targetBy } from '../answer/find';
import { notifyingOf, schemaAlertsOf, type AlertNode, type ChannelNode } from '../world/alerts';
import {
  channelDeliveries,
  emailDeliveries,
  emailEvents,
  enabledAt,
  healthOf,
  invitationDelivery,
  type DeliveryNode,
  type DeliveryStatsNode,
  type EmailEvent,
} from '../world/deliveries';
import { idOf } from '../world/ids';
import { integrationsOf } from '../world/integrations';
import { overTime } from '../world/traffic';
import type { Channel } from '../world/types';
import type { OrganizationNode, ProjectNode, World } from '../world/world';
import { channelBy, endpointProblem, slackProblem } from './alerts';

type Period = { from: string; to: string };

const within = (attempts: readonly DeliveryNode[], period: Period): DeliveryStatsNode => {
  const [from, to] = [new Date(period.from).getTime(), new Date(period.to).getTime()];
  return { attempts: attempts.filter(one => one.at >= from && one.at <= to), from, to };
};

// The API's bounds for a log: fifty attempts unless asked, two hundred at the most.
const newest = (attempts: readonly DeliveryNode[], limit: number | null | undefined) =>
  attempts.slice(0, Math.min(200, Math.max(1, Math.floor(limit ?? 50))));

const alertsOf = (world: World, project: ProjectNode) =>
  schemaAlertsOf(project, world.targetsOf(project));

const sentTo = (world: World, channel: ChannelNode, now: Date) =>
  channelDeliveries(
    channel,
    world.targetsOf(channel.project),
    alertsOf(world, channel.project),
    now,
  );

const channel = {
  deliveryStats: (
    node: ChannelNode,
    { period }: { period: Period },
    { world, now }: { world: World; now: Date },
  ) => within(sentTo(world, node, now), period),
  deliveryHealth: (
    node: ChannelNode,
    _args: unknown,
    { world, now }: { world: World; now: Date },
  ) => healthOf(sentTo(world, node, now), enabledAt(node)),
  deliveryLog: (
    node: ChannelNode,
    { period, limit }: { period: Period; limit?: number | null },
    { world, now }: { world: World; now: Date },
  ) => newest(within(sentTo(world, node, now), period).attempts, limit),
};

const ownerOf = (world: World, organization: OrganizationNode) =>
  world.membersOf(organization).find(member => member.data.owner)?.person;

// Each kind of email is shown to whoever may act on what it is about.
const visibleEvents = (world: World, organization: OrganizationNode): EmailEvent[] => {
  const shown: Record<EmailEvent, boolean> = {
    ORGANIZATION_INVITATION: can(world, organization, 'member:modify'),
    ORGANIZATION_OWNERSHIP_TRANSFER: ownerOf(world, organization) === world.viewer,
    AUDIT_LOG_EXPORT: can(world, organization, 'auditLog:export'),
    USAGE_RATE_LIMIT_WARNING: can(world, organization, 'billing:describe'),
    USAGE_RATE_LIMIT_EXCEEDED: can(world, organization, 'billing:describe'),
  };
  return emailEvents.filter(event => shown[event]);
};

const emailsOf = (world: World, organization: OrganizationNode, now: Date) => {
  const events: readonly string[] = visibleEvents(world, organization);
  if (events.length === 0) {
    throw new Error(
      "Insufficient permissions. Either 'member:modify', 'auditLog:export' or 'billing:describe', or organization ownership, is required to read email deliveries.",
    );
  }
  return emailDeliveries(organization, ownerOf(world, organization), now).filter(one =>
    events.includes(one.event),
  );
};

// A test is never recorded, so all that is kept is how many were sent, for their request ids.
const tests = new WeakMap<World, number>();

const notSent = (message: string) => ({ ok: null, error: { message, idempotencyKey: null } });

function test(
  world: World,
  organization: OrganizationNode,
  type: Channel['type'],
  subjectId: string,
  destination: { slack?: { channel: string } | null; webhook?: { endpoint: string } | null },
  standing?: ChannelNode,
) {
  const wrong =
    (destination.slack && slackProblem(destination.slack.channel)) ||
    (destination.webhook && endpointProblem(destination.webhook.endpoint));
  if (wrong) {
    return notSent(wrong);
  }
  if (destination.slack && type !== 'SLACK') {
    return notSent('Only a Slack channel has a Slack channel.');
  }
  if (destination.webhook && type === 'SLACK') {
    return notSent('A Slack channel has no endpoint.');
  }
  const to = destination.slack?.channel ?? destination.webhook?.endpoint;
  if (to == null) {
    return notSent('A destination is required.');
  }
  if (type === 'SLACK' && !integrationsOf(organization).slack) {
    return notSent('Connect Slack to the organization first.');
  }
  const count = (tests.get(world) ?? 0) + 1;
  tests.set(world, count);
  const idempotencyKey = `test:${idOf('request', 'test', String(count))}:${subjectId}`;
  // A failing channel refuses a test too, for as long as it is sent where the channel sends.
  const refused = standing?.data.to === to ? standing.data.failing : undefined;
  return refused
    ? { ok: null, error: { message: `${refused.code} ${refused.text}`, idempotencyKey } }
    : { ok: { idempotencyKey }, error: null };
}

export const deliveryResolvers: Resolvers = {
  Project: {
    alerts: (project, _args, { world }) => alertsOf(world, project),
  },
  Alert: {
    type: () => 'SCHEMA_CHANGE_NOTIFICATIONS',
  },
  AlertSlackChannel: channel,
  AlertWebhookChannel: channel,
  TeamsWebhookChannel: channel,
  DiscordWebhookChannel: channel,
  DeliveryStats: {
    totalDeliveries: stats => stats.attempts.length,
    totalFailures: stats => stats.attempts.filter(one => !one.ok).length,
    deliveriesOverTime: (stats, { resolution }) =>
      overTime(
        stats.from,
        stats.to,
        resolution,
        (start, end) => stats.attempts.filter(one => one.at >= start && one.at < end).length,
      ),
    failuresOverTime: (stats, { resolution }) =>
      overTime(
        stats.from,
        stats.to,
        resolution,
        (start, end) =>
          stats.attempts.filter(one => !one.ok && one.at >= start && one.at < end).length,
      ),
  },
  Delivery: {
    timestamp: delivery => new Date(delivery.at).toISOString(),
  },
  Organization: {
    emailDeliveryStats: (organization, { period }, { world, now }) =>
      within(emailsOf(world, organization, now), period),
    emailDeliveryHealth: (organization, _args, { world, now }) => {
      const { lastSuccessAt, lastFailureAt } = healthOf(emailsOf(world, organization, now));
      return { lastSuccessAt, lastFailureAt };
    },
    emailDeliveryLog: (organization, { period, limit }, { world, now }) =>
      newest(within(emailsOf(world, organization, now), period).attempts, limit),
    viewerCanSeeEmailDeliveries: (organization, _args, { world }) =>
      visibleEvents(world, organization).length > 0,
    viewerEmailDeliveryVisibility: (organization, _args, { world }) => {
      const events = visibleEvents(world, organization);
      return { events, isLimited: events.length < emailEvents.length };
    },
  },
  OrganizationInvitation: {
    delivery: (invitation, _args, { world, now }) =>
      invitationDelivery(
        emailDeliveries(invitation.organization, ownerOf(world, invitation.organization), now),
        invitation.data.email,
      ) ?? null,
  },
  Mutation: {
    addAlert: (_, { input }, { world }) => {
      const target = targetBy(world, { bySelector: input });
      if (!target) {
        throw new Error('Target not found');
      }
      allowed(world, target.project.organization, 'alert:modify');
      const found = notifyingOf(target.project).channels.find(one => one.id === input.channelId);
      if (!found) {
        return { ok: null, error: { message: 'Alert channel not found.' } };
      }
      const alerts = alertsOf(world, target.project);
      const addedAlert: AlertNode = {
        id: idOf('alert', target.id, 'made', String(alerts.length + 1), found.id),
        channel: found,
        target,
      };
      alerts.push(addedAlert);
      return { ok: { addedAlert, updatedProject: target.project }, error: null };
    },
    deleteAlerts: (_, { input }, { world }) => {
      const project = projectBy(world, { bySelector: input });
      if (!project) {
        throw new Error('Project not found.');
      }
      allowed(world, project.organization, 'alert:modify');
      const alerts = alertsOf(world, project);
      alerts.splice(0, alerts.length, ...alerts.filter(one => !input.alertIds.includes(one.id)));
      return { ok: { updatedProject: project }, error: null };
    },
    testDeliveryChannel: (_, { input }, { world }) => {
      const found = channelBy(world, input.channelId);
      if (!found) {
        return notSent('Alert channel not found.');
      }
      allowed(world, found.project.organization, 'alert:modify');
      return test(
        world,
        found.project.organization,
        found.data.type,
        found.id,
        input.destination,
        found,
      );
    },
    testNewDeliveryChannel: (_, { input }, { world }) => {
      const project = projectBy(world, input.project);
      if (!project) {
        throw new Error('Project not found.');
      }
      allowed(world, project.organization, 'alert:modify');
      return test(world, project.organization, input.type, project.id, input.destination);
    },
  },
};
