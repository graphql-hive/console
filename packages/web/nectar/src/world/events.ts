import { historyOf } from './history';
import { hash, idOf } from './ids';
import { invitationsOf } from './membership';
import { slugOf } from './slugs';
import { ago } from './time';
import type { Audit, Person } from './types';
import type { OrganizationNode, ProjectNode, TargetNode, World } from './world';

/**
 * Every event type the API's audit log records (`audit-logs/providers/audit-logs-types.ts`).
 * Copied by hand; `parity.spec.ts` fails when it falls behind.
 */
export const auditTypes = [
  'USER_INVITED',
  'USER_JOINED',
  'USER_REMOVED',
  'USER_SIGNED_IN',
  'USER_SIGN_IN_FAILED',
  'USER_SETTINGS_UPDATED',
  'SCIM_USER_CREATED',
  'SCIM_USER_UPDATED',
  'SCIM_GROUP_CREATED',
  'SCIM_GROUP_UPDATED',
  'SCIM_GROUP_DELETED',
  'ORGANIZATION_POLICY_UPDATED',
  'ORGANIZATION_PLAN_UPDATED',
  'ORGANIZATION_TRANSFERRED',
  'ORGANIZATION_TRANSFERRED_REQUEST',
  'PROJECT_CREATED',
  'PROJECT_POLICY_UPDATED',
  'PROJECT_SLUG_UPDATED',
  'PROJECT_DELETED',
  'TARGET_CREATED',
  'TARGET_SLUG_UPDATED',
  'TARGET_GRAPHQL_ENDPOINT_URL_UPDATED',
  'TARGET_SCHEMA_CHECK_SELF_APPROVAL_UPDATED',
  'TARGET_SCHEMA_COMPOSITION_UPDATED',
  'TARGET_CDN_ACCESS_TOKEN_CREATED',
  'TARGET_CDN_ACCESS_TOKEN_DELETED',
  'TARGET_TOKEN_CREATED',
  'TARGET_TOKEN_DELETED',
  'TARGET_DELETED',
  'ROLE_CREATED',
  'ROLE_ASSIGNED',
  'ROLE_DELETED',
  'ROLE_UPDATED',
  'SUPPORT_TICKET_CREATED',
  'SUPPORT_TICKET_UPDATED',
  'COLLECTION_CREATED',
  'COLLECTION_UPDATED',
  'COLLECTION_DELETED',
  'OPERATION_IN_DOCUMENT_COLLECTION_CREATED',
  'OPERATION_IN_DOCUMENT_COLLECTION_UPDATED',
  'OPERATION_IN_DOCUMENT_COLLECTION_DELETED',
  'ORGANIZATION_CREATED',
  'ORGANIZATION_SLUG_UPDATED',
  'ORGANIZATION_DELETED',
  'ORGANIZATION_UPDATED_INTEGRATION',
  'SUBSCRIPTION_CREATED',
  'SUBSCRIPTION_UPDATED',
  'SUBSCRIPTION_CANCELED',
  'OIDC_INTEGRATION_CREATED',
  'OIDC_INTEGRATION_DELETED',
  'OIDC_INTEGRATION_UPDATED',
  'PREFLIGHT_SCRIPT_CHANGED',
  'ORGANIZATION_ACCESS_TOKEN_CREATED',
  'ORGANIZATION_ACCESS_TOKEN_DELETED',
  'SAVED_FILTER_CREATED',
  'SAVED_FILTER_UPDATED',
  'SAVED_FILTER_DELETED',
  'SCHEMA_PUBLISHED',
  'SCHEMA_DELETED',
  'SCHEMA_VERSION_PROMOTED',
  'SCHEMA_CHECK_APPROVED',
] as const;

export type AuditType = (typeof auditTypes)[number];

/** The API keeps an audit event for a year (the table's TTL). */
export const auditDays = 365;

/** One recorded change to an organization. */
export type EventNode = {
  id: string;
  organization: OrganizationNode;
  at: number;
  type: AuditType;
  /** Left out for what the identity provider or an access token did. */
  by?: Person;
  project?: ProjectNode;
  target?: TargetNode;
  metadata: Record<string, unknown>;
};

const recorded = new WeakMap<OrganizationNode, EventNode[]>();

/** Records what a mutation did, as the API's recorder does after the change is made. */
export function record(
  world: World,
  organization: OrganizationNode,
  now: Date,
  event: Pick<EventNode, 'type' | 'project' | 'target'> & { metadata?: Record<string, unknown> },
): void {
  const events = recorded.get(organization) ?? [];
  events.unshift({
    id: idOf('audit', organization.id, 'session', String(events.length)),
    organization,
    at: now.getTime(),
    by: world.viewer,
    type: event.type,
    project: event.project,
    target: event.target,
    metadata: event.metadata ?? {},
  });
  recorded.set(organization, events);
}

const written = (world: World, organization: OrganizationNode, now: Date): EventNode[] =>
  (organization.data.audit ?? []).map((data: Audit, index): EventNode => {
    const project = world.projectsOf(organization).find(one => one.data.slug === data.project);
    return {
      id: idOf('audit', organization.id, String(index)),
      organization,
      at: new Date(ago(now, data.ago)).getTime(),
      type: data.type,
      by: data.by === undefined ? undefined : world.person(data.by),
      project,
      target: project && world.targetsOf(project).find(one => one.data.slug === data.target),
      metadata: data.metadata ?? {},
    };
  });

// What the world already says happened, told as the API would have recorded it.
function derived(world: World, organization: OrganizationNode, now: Date): EventNode[] {
  const events: EventNode[] = [];
  const add = (
    key: string,
    at: string,
    type: AuditType,
    by: string | undefined,
    rest: Pick<EventNode, 'project' | 'target' | 'metadata'>,
  ) =>
    events.push({
      id: idOf('audit', organization.id, type, key),
      organization,
      at: new Date(at).getTime(),
      type,
      by: by === undefined ? undefined : world.person(by),
      ...rest,
    });
  const owner = world.membersOf(organization).find(member => member.data.owner)?.person.key;

  for (const invitation of invitationsOf(organization)) {
    add(invitation.id, ago(now, invitation.data.sent), 'USER_INVITED', owner, {
      metadata: {
        inviteeEmail: invitation.data.email,
        roleId: world.rolesOf(organization).find(role => role.data.name === invitation.data.role)
          ?.id,
      },
    });
  }
  for (const project of world.projectsOf(organization)) {
    add(project.id, ago(now, project.data.created), 'PROJECT_CREATED', owner, {
      project,
      metadata: {
        projectId: project.id,
        projectSlug: slugOf(project),
        projectType: project.data.type,
      },
    });
    for (const target of world.targetsOf(project)) {
      const place = { project, target };
      const history = historyOf(target);
      for (const version of history.versions) {
        const { publish } = version;
        add(
          version.id,
          ago(now, publish.ago),
          publish.removed === undefined ? 'SCHEMA_PUBLISHED' : 'SCHEMA_DELETED',
          publish.by,
          {
            ...place,
            metadata: {
              projectId: project.id,
              targetId: target.id,
              serviceName: publish.service ?? null,
              schemaVersionId: version.id,
              isSchemaPublishMissingUrlErrorSelected: false,
            },
          },
        );
      }
      for (const check of history.checks) {
        const approved = check.check.approved;
        if (approved) {
          add(check.id, ago(now, approved.ago), 'SCHEMA_CHECK_APPROVED', approved.by, {
            ...place,
            metadata: {
              projectId: project.id,
              targetId: target.id,
              schemaCheckId: check.id,
              comment: approved.comment ?? null,
            },
          });
        }
      }
    }
  }
  return events;
}

/** An organization's audit log, newest first, as far back as the API keeps it. */
export function eventsOf(world: World, organization: OrganizationNode, now: Date): EventNode[] {
  const oldest = now.getTime() - auditDays * 86_400_000;
  return [
    ...(recorded.get(organization) ?? []),
    ...[...written(world, organization, now), ...derived(world, organization, now)].sort(
      (a, b) => b.at - a.at,
    ),
  ].filter(event => event.at >= oldest);
}

const browsers = [
  'Mozilla/5.0 (Macintosh; Intel Mac OS X 10.15; rv:145.0) Gecko/20100101 Firefox/145.0',
  'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/142.0.0.0 Safari/537.36',
  'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/142.0.0.0 Safari/537.36',
];

/**
 * Where an event came from. A person keeps one address and one browser; what a token did from a
 * pipeline says no browser. Documentation addresses only.
 */
export function clientOf(event: EventNode): { ipAddress: string; userAgent: string | null } {
  const key = event.by?.key ?? 'token';
  const viaToken = event.by === undefined || event.type.startsWith('SCHEMA_');
  return {
    ipAddress: `203.0.113.${1 + (hash(key, viaToken ? 13 : 11) % 254)}`,
    userAgent: viaToken ? null : (browsers[hash(key, 12) % browsers.length] as string),
  };
}
