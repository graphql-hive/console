import type { Resolvers } from '../__generated__/types';
import { connection } from '../answer/connection';
import { targetBy } from '../answer/find';
import { idOf } from '../world/ids';
import { slugOf } from '../world/slugs';
import { ago } from '../world/time';
import { retentionDays } from '../world/traffic';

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
        ? { organization, selector: { organizationSlug: slugOf(organization) } }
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
            .find(project => slugOf(project) === reference.bySelector?.projectSlug)) ??
        null
      );
    },
    target: (_, { reference }, { world }) => targetBy(world, reference) ?? null,
    targets: (_, { selector }, { world }) => {
      const organization = world.organization({ slug: selector.organizationSlug });
      const project =
        organization &&
        world.projectsOf(organization).find(found => slugOf(found) === selector.projectSlug);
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
  },
  Organization: {
    slug: organization => slugOf(organization),
    name: organization => slugOf(organization),
    cleanId: organization => slugOf(organization),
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
    memberRoles: (organization, page, { world }) => connection(world.rolesOf(organization), page),
    projects: (organization, _args, { world }) => connection(world.projectsOf(organization)),
    projectBySlug: (organization, { projectSlug }, { world }) =>
      world.projectsOf(organization).find(project => slugOf(project) === projectSlug) ?? null,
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
    slug: project => slugOf(project),
    name: project => slugOf(project),
    cleanId: project => slugOf(project),
    type: project => project.data.type,
    createdAt: (project, _args, { now }) => ago(now, project.data.created),
    targets: (project, _args, { world }) => connection(world.targetsOf(project)),
    targetBySlug: (project, { targetSlug }, { world }) =>
      world.targetsOf(project).find(target => slugOf(target) === targetSlug) ?? null,
  },
  Target: {
    slug: target => slugOf(target),
    name: target => slugOf(target),
    cleanId: target => slugOf(target),
  },
};
