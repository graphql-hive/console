import type { Resolvers } from '../__generated__/types';
import { connection } from '../answer/connection';
import { idOf } from '../world/ids';
import { ago } from '../world/time';
import type { Plan } from '../world/types';

/** Days of usage the API keeps for each plan (`USAGE_DEFAULT_LIMITATIONS` in the commerce module). */
const retentionDays: Record<Plan, number> = { HOBBY: 7, PRO: 90, ENTERPRISE: 365 };

export const organizationResolvers: Resolvers = {
  Query: {
    me: (_, _args, { world }) => world.viewer,
    organizations: (_, _args, { world }) => ({
      nodes: [...world.organizations],
      total: world.organizations.length,
    }),
    organization: (_, { reference }, { world }) =>
      world.organization(
        reference.byId != null
          ? { id: reference.byId }
          : { slug: reference.bySelector?.organizationSlug ?? '' },
      ) ?? null,
    organizationBySlug: (_, { organizationSlug }, { world }) =>
      world.organization({ slug: organizationSlug }) ?? null,
    myDefaultOrganization: (_, { previouslyVisitedOrganizationId }, { world }) => {
      const organization =
        world.organizations.find(found => found.id === previouslyVisitedOrganizationId) ??
        world.organizations[0];
      return organization
        ? { organization, selector: { organizationSlug: organization.data.slug } }
        : null;
    },
    project: (_, { reference }, { world }) => {
      if (reference.byId != null) {
        return world.project({ id: reference.byId }) ?? null;
      }
      const organization = world.organization({
        slug: reference.bySelector?.organizationSlug ?? '',
      });
      return (
        (organization &&
          world
            .projectsOf(organization)
            .find(project => project.data.slug === reference.bySelector?.projectSlug)) ??
        null
      );
    },
    target: (_, { reference }, { world }) => {
      if (reference.byId != null) {
        return world.target({ id: reference.byId }) ?? null;
      }
      const selector = reference.bySelector;
      const organization = world.organization({ slug: selector?.organizationSlug ?? '' });
      const project =
        organization &&
        world.projectsOf(organization).find(found => found.data.slug === selector?.projectSlug);
      return (
        (project &&
          world.targetsOf(project).find(target => target.data.slug === selector?.targetSlug)) ??
        null
      );
    },
    targets: (_, { selector }, { world }) => {
      const organization = world.organization({ slug: selector.organizationSlug });
      const project =
        organization &&
        world.projectsOf(organization).find(found => found.data.slug === selector.projectSlug);
      return connection(project ? world.targetsOf(project) : []);
    },
  },
  User: {
    id: person => idOf('user', person.key),
    displayName: person => person.displayName,
    fullName: person => person.fullName,
    email: person => person.email,
    isAdmin: person => person.isAdmin === true,
    provider: () => 'USERNAME_PASSWORD',
    providers: () => ['USERNAME_PASSWORD'],
    canSwitchOrganization: () => true,
    provisionInfo: () => null,
  },
  Organization: {
    slug: organization => organization.data.slug,
    name: organization => organization.data.slug,
    cleanId: organization => organization.data.slug,
    plan: organization => organization.data.plan,
    usageRetentionInDays: organization => retentionDays[organization.data.plan],
    me: (organization, _args, { world }) =>
      world.membersOf(organization).find(member => member.person === world.viewer) ?? null,
    owner: (organization, _args, { world }) => {
      const owner = world.membersOf(organization).find(member => member.data.owner);
      if (!owner) {
        throw new Error(`${organization.data.slug} has no owner.`);
      }
      return owner;
    },
    members: (organization, page, { world }) => connection(world.membersOf(organization), page),
    memberRoles: (organization, page, { world }) => connection(world.rolesOf(organization), page),
    projects: (organization, _args, { world }) => connection(world.projectsOf(organization)),
    projectBySlug: (organization, { projectSlug }, { world }) =>
      world.projectsOf(organization).find(project => project.data.slug === projectSlug) ?? null,
  },
  Member: {
    isOwner: member => member.data.owner === true,
    user: member => member.person,
  },
  MemberRole: {
    name: role => role.data.name,
    description: role => role.data.description,
    isLocked: role => role.data.locked === true,
    permissions: role => [...role.data.permissions],
    membersCount: (role, _args, { world }) =>
      world.membersOf(role.organization).filter(member => member.role === role).length,
  },
  Project: {
    slug: project => project.data.slug,
    name: project => project.data.slug,
    cleanId: project => project.data.slug,
    type: project => project.data.type,
    createdAt: (project, _args, { now }) => ago(now, project.data.created),
    targets: (project, _args, { world }) => connection(world.targetsOf(project)),
    targetBySlug: (project, { targetSlug }, { world }) =>
      world.targetsOf(project).find(target => target.data.slug === targetSlug) ?? null,
  },
  Target: {
    slug: target => target.data.slug,
    name: target => target.data.slug,
    cleanId: target => target.data.slug,
  },
};
