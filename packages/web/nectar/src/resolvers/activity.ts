import type { Resolvers } from '../__generated__/types';
import { allowed, can, noAccess, visibleProjects } from '../answer/can';
import { connection } from '../answer/connection';
import { activityOf, attentionOf, markSeen, seenAt, type ActivityNode } from '../world/activity';
import { mail } from '../world/deliveries';
import { clientOf, eventsOf } from '../world/events';
import { preferencesOf } from '../world/preferences';
import { slugOf } from '../world/slugs';
import type { OrganizationNode, World } from '../world/world';

const organizationOnly: ReadonlySet<ActivityNode['type']> = new Set([
  'MEMBER_INVITED',
  'MEMBER_JOINED',
  'MEMBER_REMOVED',
]);

// The feed as the viewer may read it: their projects, members only for who may see members, the
// plan only for who may see billing.
function feed(world: World, organization: OrganizationNode, now: Date): ActivityNode[] {
  const members = can(world, organization, 'member:describe');
  const billing = can(world, organization, 'billing:describe');
  const { activityKinds } = preferencesOf(world, world.viewer);
  return activityOf(world, organization, visibleProjects(world, organization), now).filter(
    entry =>
      (members || !organizationOnly.has(entry.type)) &&
      (billing || entry.type !== 'PLAN_CHANGED') &&
      // What needs attention is shown whatever kinds the viewer turned off.
      (entry.needsAttention || activityKinds.includes(entry.kind)),
  );
}

const day = (moment: string) => moment.slice(0, 10);

export const activityResolvers: Resolvers = {
  Organization: {
    activity: (organization, { first, after, filter }, { world, now }) =>
      connection(
        feed(world, organization, now).filter(
          entry =>
            (!filter?.kinds || filter.kinds.includes(entry.kind)) &&
            (filter?.projectId == null || entry.project?.id === filter.projectId) &&
            (filter?.targetId == null || entry.target?.id === filter.targetId) &&
            (filter?.needsAttention !== true || entry.needsAttention),
        ),
        { first, after },
      ),
    attention: (organization, _args, { world, now }) =>
      attentionOf(
        world,
        organization,
        visibleProjects(world, organization),
        {
          channels: true,
          usage: can(world, organization, 'billing:describe'),
          tokens: true,
          members: can(world, organization, 'member:modify'),
        },
        now,
      ).filter(
        item =>
          item.type !== 'CHANNEL_FAILING' ||
          (item.project !== undefined && can(world, item.project, 'alert:modify')),
      ),
    viewerUnseenActivityCount: (organization, _args, { world, now }) => {
      const seen = seenAt(world.viewer, organization, now);
      const { bellOnlyForAttention } = preferencesOf(world, world.viewer);
      return feed(world, organization, now).filter(
        entry => entry.at > seen && (!bellOnlyForAttention || entry.needsAttention),
      ).length;
    },
    auditLog: (organization, { first, after, filter }, { world, now }) => {
      allowed(world, organization, 'auditLog:export');
      const from = filter?.startDate ? new Date(filter.startDate).getTime() : -Infinity;
      const to = filter?.endDate ? new Date(filter.endDate).getTime() : Infinity;
      return connection(
        eventsOf(world, organization, now).filter(
          event =>
            event.at >= from &&
            event.at <= to &&
            (!filter?.eventTypes || filter.eventTypes.includes(event.type)),
        ),
        { first, after },
      );
    },
  },
  ActivityEntry: {
    at: entry => new Date(entry.at).toISOString(),
    project: entry => entry.project ?? null,
    target: entry => entry.target ?? null,
    subject: entry => entry.subject ?? null,
    entityId: entry => entry.entityId ?? null,
    seen: (entry, _args, { world, now }) =>
      entry.at <= seenAt(world.viewer, entry.organization, now),
  },
  AttentionItem: {
    at: item => new Date(item.at).toISOString(),
    project: item => item.project ?? null,
    target: item => item.target ?? null,
    subject: item => item.subject ?? null,
    entityId: item => item.entityId ?? null,
  },
  AuditLogEvent: {
    eventType: event => event.type,
    eventTime: event => new Date(event.at).toISOString(),
    user: event => event.by ?? null,
    userEmail: event => event.by?.email ?? null,
    ipAddress: event => clientOf(event).ipAddress,
    userAgent: event => clientOf(event).userAgent,
    project: event => event.project ?? null,
    target: event => event.target ?? null,
  },
  Mutation: {
    markActivitySeen: (_, { input }, { world, now }) => {
      const reference = input.organization;
      const organization = world.organizations.find(one =>
        reference.byId != null
          ? one.id === reference.byId
          : slugOf(one) === reference.bySelector?.organizationSlug,
      );
      if (!organization) {
        return { ok: null, error: { message: 'Organization not found.' } };
      }
      markSeen(world.viewer, organization, now);
      return { ok: { organization }, error: null };
    },
    // The file is made by a worker and mailed; nectar has no file to give, only an address for one.
    exportOrganizationAuditLog: (_, { input }, { world, now }) => {
      const organization = world.organization({ slug: input.selector.organizationSlug });
      if (!organization) {
        throw noAccess('auditLog:export');
      }
      allowed(world, organization, 'auditLog:export');
      const from = new Date(input.filter.startDate).getTime();
      const to = new Date(input.filter.endDate).getTime();
      const found = eventsOf(world, organization, now).some(
        event => event.at >= from && event.at <= to,
      );
      if (!found) {
        return { ok: null, error: { message: 'No audit logs found for the given date range' } };
      }
      mail(organization, 'AUDIT_LOG_EXPORT', world.viewer.email, 'Hive - Audit Log Report', now);
      return {
        ok: {
          url: `https://files.nectar.example/audit-logs/${organization.id}/${Math.floor(now.getTime() / 1000)}-${day(input.filter.startDate)}-${day(input.filter.endDate)}.csv`,
        },
        error: null,
      };
    },
  },
};
