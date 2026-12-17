import type { Resolvers, TokenExpirationPeriod } from '../__generated__/types';
import { intersect, resourceIds, resources, written } from '../answer/assignment';
import { allowed, can } from '../answer/can';
import { connection } from '../answer/connection';
import { projectBy } from '../answer/find';
import { offered, permissionAnswer, permissionGroupsFor } from '../answer/permissions';
import {
  accessTokenPermissionGroups,
  levelOf,
  type PermissionLevel,
} from '../world/permission-groups';
import { groupsOf, provisionOf } from '../world/sso';
import { ago, ahead } from '../world/time';
import { addToken, keyOf, removeToken, tokensOf, type TokenNode } from '../world/tokens';
import type { Assignment } from '../world/types';
import type { MemberNode, OrganizationNode, ProjectNode, World } from '../world/world';

const assignable = new Set<string>(
  accessTokenPermissionGroups.flatMap(group => group.permissions.map(permission => permission.id)),
);

const projectLevels = new Set<PermissionLevel>(['PROJECT', 'TARGET', 'SERVICE', 'APP_DEPLOYMENT']);
const inProject = (permission: string) => projectLevels.has(levelOf(permission));

const levels: ReadonlyArray<[PermissionLevel, string]> = [
  ['ORGANIZATION', 'Organization'],
  ['PROJECT', 'Project'],
  ['TARGET', 'Target'],
  ['SERVICE', 'Service'],
  ['APP_DEPLOYMENT', 'App Deployment'],
];

// The API shows 20 tokens a page at most, and that many when it is not told.
const page = ({ first, after }: { first?: number | null; after?: string | null }) => ({
  first: first && first > 0 ? Math.min(first, 20) : 20,
  after,
});

function expiresAt(token: TokenNode, now: Date): string | null {
  if (token.expiresAt !== undefined) {
    return token.expiresAt;
  }
  if (token.data.expired) {
    return ago(now, token.data.expired);
  }
  return token.data.expiresIn ? ahead(now, token.data.expiresIn) : null;
}

const expired = (token: TokenNode, now: Date) => {
  const end = expiresAt(token, now);
  return end !== null && new Date(end) <= now;
};

// The API counts whole calendar months, keeping the day where the month has it.
function monthsFrom(now: Date, months: number): Date {
  const date = new Date(now);
  const day = date.getUTCDate();
  date.setUTCDate(1);
  date.setUTCMonth(date.getUTCMonth() + months);
  const last = new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth() + 1, 0)).getUTCDate();
  date.setUTCDate(Math.min(day, last));
  return date;
}

function endOf(period: TokenExpirationPeriod | null | undefined, now: Date): string | null {
  switch (period) {
    case 'ONE_WEEK':
      return ahead(now, { days: 7 });
    case 'TWO_WEEKS':
      return ahead(now, { days: 14 });
    case 'ONE_MONTH':
      return monthsFrom(now, 1).toISOString();
    case 'SIX_MONTHS':
      return monthsFrom(now, 6).toISOString();
    case 'ONE_YEAR':
      return monthsFrom(now, 12).toISOString();
    default:
      return null;
  }
}

// The API's rules and wording for a token's title and description.
function problems(title: string, description: string | null | undefined) {
  const named = title.trim();
  const details = {
    title: !/^[ a-zA-Z0-9_-]+$/.test(named)
      ? 'Can only contain letters, numbers, " ", "_", and "-"'
      : named.length < 2
        ? 'Minimum length is 2 characters'
        : named.length > 100
          ? 'Maximum length is 100 characters'
          : null,
    description:
      (description?.trim().length ?? 0) > 248 ? 'Maximum length is 248 characters' : null,
  };
  return details.title || details.description
    ? { ok: null, error: { message: 'Invalid input provided.', details } }
    : null;
}

const unique = (permissions: readonly string[]) => [...new Set(permissions)];

type Grant = { permissions: ReadonlySet<string>; assigned: readonly Assignment[] | undefined };

/** What a token may do and where. A personal one is held to what its member may do. */
function grantsOf(world: World, token: TokenNode): Grant[] {
  const data = token.data;
  if (token.__typename === 'ProjectAccessToken') {
    return [
      {
        permissions: new Set(data.permissions ?? []),
        assigned: [{ project: token.project?.data.slug ?? '', targets: data.targets }],
      },
    ];
  }
  const member = token.member;
  if (!member) {
    return [{ permissions: new Set(data.permissions ?? []), assigned: data.assigned }];
  }
  if (!world.membersOf(token.organization).includes(member)) {
    return [];
  }
  const within = (role: readonly string[]) =>
    new Set(data.permissions ? data.permissions.filter(one => role.includes(one)) : role);
  const provision = provisionOf(member.person, token.organization);
  if (provision && !provision.pending) {
    // SCIM manages them: their groups say what they may do, not their own role.
    return provision.disabled
      ? []
      : groupsOf(world, token.organization)
          .filter(group => group.data.members.includes(member.person.key))
          .flatMap(group => group.mappings)
          .map(mapping => ({
            permissions: within(mapping.role.data.permissions),
            assigned: intersect(data.assigned, mapping.assigned),
          }));
  }
  if (!member.role.data.permissions.includes('personalAccessToken:modify')) {
    return [];
  }
  return [
    {
      permissions: within(member.role.data.permissions),
      assigned: intersect(data.assigned, member.assigned),
    },
  ];
}

function resolved(world: World, token: TokenNode, includeAll: boolean) {
  return grantsOf(world, token).flatMap(grant => {
    const ids = resourceIds(token.organization, grant.assigned);
    return levels
      .filter(([level]) => !(token.project && level === 'ORGANIZATION'))
      .map(([level, title]) => ({
        level,
        title,
        resolvedResourceIds: ids[level].length ? ids[level] : null,
        resolvedPermissionGroups: accessTokenPermissionGroups
          .map(group => ({
            title: group.title,
            permissions: group.permissions
              .filter(permission => levelOf(permission.id) === level)
              .map(permission => ({
                permission: permissionAnswer(permission),
                isGranted: grant.permissions.has(permission.id),
              }))
              .filter(permission => includeAll || permission.isGranted),
          }))
          .filter(group => group.permissions.length > 0),
      }))
      .filter(
        group =>
          includeAll || (group.resolvedPermissionGroups.length > 0 && group.resolvedResourceIds),
      );
  });
}

const kind = (world: World, organization: OrganizationNode, typename: TokenNode['__typename']) =>
  tokensOf(world, organization).filter(token => token.__typename === typename);

const ofProject = (world: World, project: ProjectNode) =>
  kind(world, project.organization, 'ProjectAccessToken').filter(
    token => token.project === project,
  );

const ofMember = (world: World, member: MemberNode, now: Date, includeExpired?: boolean | null) =>
  kind(world, member.organization, 'PersonalAccessToken').filter(
    token => token.member === member && (includeExpired !== false || !expired(token, now)),
  );

// A personal token is listed for the organization only while its member is still in it.
const everyToken = (world: World, organization: OrganizationNode) =>
  tokensOf(world, organization).filter(
    token => !token.member || world.membersOf(organization).includes(token.member),
  );

const organizationBy = (
  world: World,
  reference: { byId?: string | null; bySelector?: { organizationSlug: string } | null },
) =>
  world.organization(
    reference.byId != null
      ? { id: reference.byId }
      : { slug: reference.bySelector?.organizationSlug ?? '' },
  );

const refuse = (permission: string): never => {
  throw new Error(`Missing permission for performing '${permission}' on resource`);
};

const token = {
  title: (node: TokenNode) => node.data.title,
  description: (node: TokenNode) => node.data.description ?? null,
  firstCharacters: (node: TokenNode) => keyOf(node).slice(0, 10),
  createdAt: (node: TokenNode, _args: unknown, { now }: { now: Date }) =>
    ago(now, node.data.created),
  expiresAt: (node: TokenNode, _args: unknown, { now }: { now: Date }) => expiresAt(node, now),
  resolvedResourcePermissionGroups: (
    node: TokenNode,
    { includeAll }: { includeAll: boolean },
    { world }: { world: World },
  ) => resolved(world, node, includeAll),
};

function remove(world: World, id: string, onlyOrganization = false) {
  const found = world.organizations
    .flatMap(organization => tokensOf(world, organization))
    .find(one => one.id === id);
  if (!found || (onlyOrganization && found.__typename !== 'OrganizationAccessToken')) {
    return 'The access token does not exist.';
  }
  if (!can(world, found.organization, 'accessToken:modify')) {
    if (found.project) {
      allowed(world, found.organization, 'projectAccessToken:modify');
    } else if (found.member) {
      allowed(world, found.organization, 'personalAccessToken:modify');
      if (found.member.person !== world.viewer) {
        refuse('personalAccessToken:modify');
      }
    } else {
      refuse('accessToken:modify');
    }
  }
  removeToken(world, found);
  return null;
}

export const tokenResolvers: Resolvers = {
  Organization: {
    availableOrganizationAccessTokenPermissionGroups: organization =>
      permissionGroupsFor(organization, accessTokenPermissionGroups),
    accessTokens: (organization, args, { world }) => {
      allowed(world, organization, 'accessToken:modify');
      return connection(kind(world, organization, 'OrganizationAccessToken'), page(args));
    },
    accessToken: (organization, { id }, { world }) => {
      allowed(world, organization, 'accessToken:modify');
      return (
        kind(world, organization, 'OrganizationAccessToken').find(one => one.id === id) ?? null
      );
    },
    allAccessTokens: (organization, args, { world }) => {
      allowed(world, organization, 'accessToken:modify');
      return connection(everyToken(world, organization), page(args));
    },
    accessTokenById: (organization, { id }, { world }) => {
      allowed(world, organization, 'accessToken:modify');
      return everyToken(world, organization).find(one => one.id === id) ?? null;
    },
  },
  Project: {
    availableProjectAccessTokenPermissionGroups: (project, _args, { world }) => {
      allowed(world, project.organization, 'projectAccessToken:modify');
      return permissionGroupsFor(project.organization, accessTokenPermissionGroups, inProject);
    },
    accessTokens: (project, args, { world }) => {
      allowed(world, project.organization, 'projectAccessToken:modify');
      return connection(ofProject(world, project), page(args));
    },
    accessToken: (project, { id }, { world }) => {
      allowed(world, project.organization, 'projectAccessToken:modify');
      return ofProject(world, project).find(one => one.id === id) ?? null;
    },
    viewerCanManageProjectAccessTokens: (project, _args, { world }) =>
      can(world, project.organization, 'projectAccessToken:modify'),
  },
  Member: {
    availablePersonalAccessTokenPermissionGroups: member =>
      permissionGroupsFor(
        member.organization,
        accessTokenPermissionGroups,
        () => true,
        permission => member.role.data.permissions.includes(permission),
      ),
    accessTokens: (member, { includeExpired, ...args }, { world, now }) =>
      connection(ofMember(world, member, now, includeExpired), page(args)),
    accessToken: (member, { id, includeExpired }, { world, now }) =>
      ofMember(world, member, now, includeExpired).find(one => one.id === id) ?? null,
  },
  OrganizationAccessToken: {
    ...token,
    permissions: node => [...(node.data.permissions ?? [])],
    resources: (node, _args, { world }) => resources(world, node.organization, node.data.assigned),
  },
  ProjectAccessToken: token,
  PersonalAccessToken: token,
  Mutation: {
    createOrganizationAccessToken: (_, { input }, { world, now }) => {
      const invalid = problems(input.title, input.description);
      if (invalid) {
        return invalid;
      }
      const organization =
        organizationBy(world, input.organization) ?? refuse('accessToken:modify');
      allowed(world, organization, 'accessToken:modify');
      const created = addToken(world, {
        __typename: 'OrganizationAccessToken',
        organization,
        data: {
          title: input.title.trim(),
          description: input.description ?? undefined,
          created: {},
          permissions: unique(input.permissions).filter(
            permission => assignable.has(permission) && offered(organization, permission),
          ),
          assigned: written(world, input.resources),
        },
        expiresAt: endOf(input.expirationPeriod, now),
      });
      return {
        ok: { createdOrganizationAccessToken: created, privateAccessKey: keyOf(created) },
        error: null,
      };
    },
    createProjectAccessToken: (_, { input }, { world, now }) => {
      const invalid = problems(input.title, input.description);
      if (invalid) {
        return invalid;
      }
      const project = projectBy(world, input.project) ?? refuse('projectAccessToken:modify');
      allowed(world, project.organization, 'projectAccessToken:modify');
      const reached = written(world, {
        mode: 'GRANULAR',
        projects: [{ projectId: project.id, targets: input.resources }],
      });
      const created = addToken(world, {
        __typename: 'ProjectAccessToken',
        organization: project.organization,
        project,
        data: {
          title: input.title.trim(),
          description: input.description ?? undefined,
          created: {},
          permissions: input.permissions.filter(inProject),
          targets: reached?.[0]?.targets,
        },
        expiresAt: endOf(input.expirationPeriod, now),
      });
      return {
        ok: { createdProjectAccessToken: created, privateAccessKey: keyOf(created) },
        error: null,
      };
    },
    createPersonalAccessToken: (_, { input }, { world, now }) => {
      const invalid = problems(input.title, input.description);
      if (invalid) {
        return invalid;
      }
      const organization =
        organizationBy(world, input.organization) ?? refuse('personalAccessToken:modify');
      allowed(world, organization, 'personalAccessToken:modify');
      const member =
        world.membersOf(organization).find(one => one.person === world.viewer) ??
        refuse('personalAccessToken:modify');
      const provision = provisionOf(member.person, organization);
      const managed = provision !== undefined && !provision.pending;
      // A member SCIM manages may do what their groups' roles may; anyone else, what their own may.
      const may = new Set(
        managed
          ? groupsOf(world, organization)
              .filter(group => group.data.members.includes(member.person.key))
              .flatMap(group => group.mappings.flatMap(mapping => mapping.role.data.permissions))
          : member.role.data.permissions,
      );
      const reached = written(world, input.resources);
      const created = addToken(world, {
        __typename: 'PersonalAccessToken',
        organization,
        member,
        data: {
          title: input.title.trim(),
          description: input.description ?? undefined,
          created: {},
          permissions: input.permissions
            ? unique(input.permissions).filter(
                permission =>
                  may.has(permission) &&
                  (managed || (assignable.has(permission) && offered(organization, permission))),
              )
            : undefined,
          assigned: managed ? reached : intersect(reached, member.assigned),
        },
        expiresAt: endOf(input.expirationPeriod, now),
      });
      return {
        ok: { createdPersonalAccessToken: created, privateAccessKey: keyOf(created) },
        error: null,
      };
    },
    deleteOrganizationAccessToken: (_, { input }, { world }) => {
      const id = input.organizationAccessToken.byId ?? '';
      const message = remove(world, id, true);
      return message
        ? { ok: null, error: { message } }
        : { ok: { deletedOrganizationAccessTokenId: id }, error: null };
    },
    deleteAccessToken: (_, { input }, { world }) => {
      const id = input.accessToken.byId ?? '';
      const message = remove(world, id);
      return message
        ? { ok: null, error: { message } }
        : { ok: { deletedAccessTokenId: id }, error: null };
    },
  },
};
