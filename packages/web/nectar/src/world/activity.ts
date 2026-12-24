import { channelsOf, evaluate, reaches, rulesOf } from './alerts';
import { eventsOf, type AuditType, type EventNode } from './events';
import { historyOf, proposalsOf } from './history';
import { idOf } from './ids';
import { provisionOf } from './sso';
import { ago, ahead } from './time';
import { tokensOf } from './tokens';
import { monthOf } from './traffic';
import type { Person } from './types';
import type { OrganizationNode, ProjectNode, TargetNode, World } from './world';

const day = 86_400_000;

/** How far back the feed goes. */
export const activityDays = 30;
/** A token is worth a word this long before it runs out. */
export const expiringDays = 7;

export type ActivityKind = 'SCHEMA' | 'ALERTS' | 'ORGANIZATION';

export type ActivityType =
  | 'SCHEMA_PUBLISHED'
  | 'SCHEMA_COMPOSITION_FAILED'
  | 'SCHEMA_CHECK_FAILED'
  | 'SCHEMA_CHECK_APPROVED'
  | 'PROPOSAL_OPENED'
  | 'PROPOSAL_APPROVED'
  | 'PROPOSAL_IMPLEMENTED'
  | 'PROPOSAL_CLOSED'
  | 'ALERT_FIRING'
  | 'ALERT_RECOVERED'
  | 'MEMBER_INVITED'
  | 'MEMBER_JOINED'
  | 'MEMBER_REMOVED'
  | 'PROJECT_CREATED'
  | 'PROJECT_DELETED'
  | 'TARGET_CREATED'
  | 'TARGET_DELETED'
  | 'PLAN_CHANGED';

export type ActorNode = { name: string; user: Person | null };

export type ActivityNode = {
  id: string;
  organization: OrganizationNode;
  type: ActivityType;
  kind: ActivityKind;
  at: number;
  actors: ActorNode[];
  project?: ProjectNode;
  target?: TargetNode;
  subject?: string;
  /** The id of what it is about, where that has a page of its own. */
  entityId?: string;
  count: number;
  needsAttention: boolean;
};

// The audit events worth telling everyone, as the feed calls them.
const told: Partial<Record<AuditType, ActivityType>> = {
  USER_INVITED: 'MEMBER_INVITED',
  USER_JOINED: 'MEMBER_JOINED',
  USER_REMOVED: 'MEMBER_REMOVED',
  PROJECT_CREATED: 'PROJECT_CREATED',
  PROJECT_DELETED: 'PROJECT_DELETED',
  TARGET_CREATED: 'TARGET_CREATED',
  TARGET_DELETED: 'TARGET_DELETED',
  ORGANIZATION_PLAN_UPDATED: 'PLAN_CHANGED',
};

const subjectOf = (event: EventNode): string | undefined => {
  const { metadata } = event;
  const named =
    metadata.inviteeEmail ??
    metadata.removedUserEmail ??
    metadata.targetSlug ??
    metadata.projectSlug ??
    metadata.newPlan;
  return typeof named === 'string' ? named : undefined;
};

const proposalTypes = {
  APPROVED: 'PROPOSAL_APPROVED',
  IMPLEMENTED: 'PROPOSAL_IMPLEMENTED',
  CLOSED: 'PROPOSAL_CLOSED',
} as const;

const dayOf = (at: number) => Math.floor(at / day);

function schemaActivity(world: World, target: TargetNode, now: Date): ActivityNode[] {
  const project = target.project;
  const organization = project.organization;
  const actor = (by: string): ActorNode => {
    const user = world.person(by) ?? null;
    return { name: user?.displayName ?? by, user };
  };
  const entry = (
    type: ActivityType,
    key: string,
    at: string,
    by: readonly string[],
    rest: Partial<Pick<ActivityNode, 'subject' | 'count' | 'needsAttention'>> = {},
  ): ActivityNode => ({
    entityId: key,
    id: idOf('activity', target.id, type, key),
    organization,
    type,
    kind: 'SCHEMA',
    at: new Date(at).getTime(),
    actors: [...new Set(by)].map(actor),
    project,
    target,
    count: 1,
    needsAttention: false,
    ...rest,
  });

  const entries: ActivityNode[] = [];
  const { versions, checks } = historyOf(target);
  const composing = versions[0]?.composed.sdl !== undefined;
  let run: { entry: ActivityNode; by: string[] } | undefined;
  versions.forEach((version, index) => {
    const at = ago(now, version.publish.ago);
    if (!version.composed.sdl) {
      run = undefined;
      entries.push(
        entry('SCHEMA_COMPOSITION_FAILED', version.id, at, [version.publish.by], {
          subject: version.publish.service,
          needsAttention: index === 0 && !composing,
        }),
      );
      return;
    }
    // Publishes that follow one another on a day are run as one, as a release usually is several.
    if (run && dayOf(run.entry.at) === dayOf(new Date(at).getTime())) {
      run.by.push(version.publish.by);
      run.entry.count += 1;
      run.entry.actors = [...new Set(run.by)].map(actor);
      run.entry.subject = undefined;
      return;
    }
    const first = entry('SCHEMA_PUBLISHED', version.id, at, [version.publish.by], {
      subject: version.publish.service,
    });
    run = { entry: first, by: [version.publish.by] };
    entries.push(first);
  });

  const latest = new Set<string>();
  for (const check of checks) {
    const service = check.check.service ?? '';
    const newest = !latest.has(service);
    latest.add(service);
    const approved = check.check.approved;
    if (approved) {
      entries.push(
        entry('SCHEMA_CHECK_APPROVED', check.id, ago(now, approved.ago), [approved.by], {
          subject: check.check.service,
        }),
      );
    }
    if (check.__typename === 'FailedSchemaCheck' || approved) {
      entries.push(
        entry('SCHEMA_CHECK_FAILED', check.id, ago(now, check.check.ago), [check.check.by], {
          subject: check.check.service,
          count: Math.max(1, check.unapproved.length),
          needsAttention: newest && !approved && check.__typename === 'FailedSchemaCheck',
        }),
      );
    }
  }

  for (const proposal of proposalsOf(target)) {
    const { data } = proposal;
    if (data.stage !== 'DRAFT' || proposal.stage !== 'DRAFT') {
      entries.push(
        entry('PROPOSAL_OPENED', proposal.id, ago(now, data.created), [data.by], {
          subject: data.title,
        }),
      );
    }
    const moved = proposal.stage === 'OPEN' || proposal.stage === 'DRAFT' ? undefined : proposal;
    if (moved) {
      entries.push(
        entry(
          proposalTypes[moved.stage as keyof typeof proposalTypes],
          proposal.id,
          ago(now, moved.updated),
          [],
          {
            subject: data.title,
          },
        ),
      );
    }
  }
  return entries;
}

function alertActivity(target: TargetNode, now: Date): ActivityNode[] {
  return rulesOf(target).flatMap(rule =>
    evaluate(rule, now).incidents.flatMap(incident => {
      const entry = (type: 'ALERT_FIRING' | 'ALERT_RECOVERED', at: number): ActivityNode => ({
        id: idOf('activity', incident.id, type),
        organization: target.project.organization,
        type,
        kind: 'ALERTS',
        at,
        actors: [],
        project: target.project,
        target,
        subject: rule.data.name,
        entityId: rule.id,
        count: 1,
        needsAttention: type === 'ALERT_FIRING' && incident.resolvedAt === undefined,
      });
      return [
        entry('ALERT_FIRING', incident.startedAt),
        ...(incident.resolvedAt === undefined
          ? []
          : [entry('ALERT_RECOVERED', incident.resolvedAt)]),
      ];
    }),
  );
}

/**
 * An organization's feed, newest first, from the projects given: what its history, its alert rules
 * and its audit log already say, told for people and not for a record.
 */
export function activityOf(
  world: World,
  organization: OrganizationNode,
  projects: readonly ProjectNode[],
  now: Date,
): ActivityNode[] {
  const oldest = now.getTime() - activityDays * day;
  const targets = projects.flatMap(project => world.targetsOf(project));
  const fromAudit = eventsOf(world, organization, now).flatMap((event): ActivityNode[] => {
    const type = told[event.type];
    if (!type || (event.project && !projects.includes(event.project))) {
      return [];
    }
    return [
      {
        id: idOf('activity', event.id),
        organization,
        type,
        kind: 'ORGANIZATION',
        at: event.at,
        actors: event.by ? [{ name: event.by.displayName, user: event.by }] : [],
        project: event.project,
        target: event.target,
        subject: subjectOf(event),
        count: 1,
        needsAttention: false,
      },
    ];
  });
  return [
    ...fromAudit,
    ...targets.flatMap(target => schemaActivity(world, target, now)),
    ...targets.flatMap(target => alertActivity(target, now)),
  ]
    .filter(entry => entry.at >= oldest && entry.at <= now.getTime())
    .sort((a, b) => b.at - a.at);
}

const lastSeen = new WeakMap<Person, WeakMap<OrganizationNode, number>>();

/** A session starts this long after the viewer last looked at the feed. */
const away = { hours: 3 };

/** When a person last marked an organization's activity as seen. */
export const seenAt = (person: Person, organization: OrganizationNode, now: Date): number =>
  lastSeen.get(person)?.get(organization) ?? new Date(ago(now, away)).getTime();

export function markSeen(person: Person, organization: OrganizationNode, now: Date): void {
  const seen = lastSeen.get(person) ?? new WeakMap<OrganizationNode, number>();
  seen.set(organization, now.getTime());
  lastSeen.set(person, seen);
}

export type AttentionType =
  | 'ALERT_FIRING'
  | 'SCHEMA_CHECK_FAILING'
  | 'SCHEMA_NOT_COMPOSING'
  | 'CHANNEL_FAILING'
  | 'USAGE_LIMIT_EXCEEDED'
  | 'USAGE_LIMIT_NEAR'
  | 'ACCESS_TOKEN_EXPIRING'
  | 'MEMBERS_AWAITING_CONFIRMATION';

export type AttentionNode = {
  id: string;
  type: AttentionType;
  severity: 'DANGER' | 'WARNING' | 'INFO';
  at: number;
  project?: ProjectNode;
  target?: TargetNode;
  subject?: string;
  /** The id of what it is about, where that has a page of its own. */
  entityId?: string;
  count: number;
};

const severities = { DANGER: 0, WARNING: 1, INFO: 2 } as const;

const fromActivity = {
  ALERT_FIRING: 'ALERT_FIRING',
  SCHEMA_CHECK_FAILED: 'SCHEMA_CHECK_FAILING',
  SCHEMA_COMPOSITION_FAILED: 'SCHEMA_NOT_COMPOSING',
} as const;

/** What an organization may be told about beyond its projects. */
export type Reach = { channels: boolean; usage: boolean; tokens: boolean; members: boolean };

/**
 * What is wrong in an organization right now, most urgent first and then longest standing. It is
 * read off the same world the pages show, so each item is there to be found on its page.
 */
export function attentionOf(
  world: World,
  organization: OrganizationNode,
  projects: readonly ProjectNode[],
  reach: Reach,
  now: Date,
): AttentionNode[] {
  const items: AttentionNode[] = activityOf(world, organization, projects, now)
    .filter(entry => entry.needsAttention && entry.type in fromActivity)
    .map(entry => ({
      id: idOf('attention', entry.id),
      type: fromActivity[entry.type as keyof typeof fromActivity],
      severity: 'DANGER',
      at: entry.at,
      project: entry.project,
      target: entry.target,
      subject: entry.subject,
      entityId: entry.entityId,
      count: entry.count,
    }));
  const add = (item: Omit<AttentionNode, 'id' | 'count'> & { key: string; count?: number }) =>
    items.push({ count: 1, ...item, id: idOf('attention', organization.id, item.type, item.key) });

  if (reach.channels) {
    for (const channel of channelsOf(organization)) {
      const project = projects.find(one => reaches(channel, one));
      if (project) {
        if (channel.data.failing && !channel.data.disabled) {
          add({
            key: channel.id,
            type: 'CHANNEL_FAILING',
            severity: 'DANGER',
            at: new Date(ago(now, channel.data.failing.since)).getTime(),
            project,
            subject: channel.data.name,
            entityId: channel.id,
          });
        }
      }
    }
  }
  if (reach.usage) {
    const month = monthOf(organization.data, now, now.getUTCFullYear(), now.getUTCMonth());
    if (month.pausedAt !== undefined) {
      add({ key: '', type: 'USAGE_LIMIT_EXCEEDED', severity: 'DANGER', at: month.pausedAt });
    } else if (month.warned) {
      add({ key: '', type: 'USAGE_LIMIT_NEAR', severity: 'WARNING', at: month.warned.at });
    }
  }
  if (reach.tokens) {
    for (const token of tokensOf(world, organization)) {
      const expires =
        token.expiresAt ?? (token.data.expiresIn ? ahead(now, token.data.expiresIn) : null);
      const at = expires === null ? undefined : new Date(expires).getTime();
      if (
        at !== undefined &&
        at > now.getTime() &&
        at - now.getTime() <= expiringDays * day &&
        (token.member === undefined || token.member.person === world.viewer)
      ) {
        add({
          key: token.id,
          type: 'ACCESS_TOKEN_EXPIRING',
          severity: 'WARNING',
          at,
          project: token.project,
          subject: token.data.title,
          entityId: token.id,
        });
      }
    }
  }
  if (reach.members) {
    const waiting = world
      .membersOf(organization)
      .filter(member => provisionOf(member.person, organization)?.pending === true);
    if (waiting.length > 0) {
      add({
        key: '',
        type: 'MEMBERS_AWAITING_CONFIRMATION',
        severity: 'INFO',
        at: now.getTime(),
        count: waiting.length,
      });
    }
  }
  return items.sort((a, b) => severities[a.severity] - severities[b.severity] || a.at - b.at);
}
