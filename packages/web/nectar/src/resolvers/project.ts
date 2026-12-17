import type { Resolvers } from '../__generated__/types';
import { can } from '../answer/can';
import { connection } from '../answer/connection';
import { withinRetention } from '../answer/retention';
import { reservedSlugs, slugProblem } from '../answer/slug';
import { contractsOf } from '../world/settings';
import { slugOf } from '../world/slugs';
import { ago } from '../world/time';
import { overTime, projectRequests } from '../world/traffic';

const week = 7 * 24 * 3_600_000;

const span = (period: { from: string; to: string }) =>
  [new Date(period.from).getTime(), new Date(period.to).getTime()] as const;

/** The targets the API gives every new project. */
const firstTargets = ['production', 'staging', 'development'];

const refused = (message: string, slug: string | null = null) => ({
  ok: null,
  error: { message, inputErrors: { slug } },
});

export const projectResolvers: Resolvers = {
  Organization: {
    viewerCanCreateProject: (organization, _args, { world }) =>
      can(world, organization, 'project:create'),
  },
  Project: {
    totalRequests: (project, { period }, { now, world }) => {
      withinRetention(project.organization, span(period)[0], now);
      return projectRequests(world.targetsOf(project), now, ...span(period));
    },
    requestsOverTime: (project, { period, resolution }, { now, world }) => {
      withinRetention(project.organization, span(period)[0], now);
      return overTime(...span(period), resolution, (start, end) =>
        projectRequests(world.targetsOf(project), now, start, end),
      );
    },
    schemaVersionsCount: (project, { period }, { now }) => {
      const [from, to] = period
        ? span(period)
        : [new Date(ago(now, project.data.created)).getTime(), now.getTime()];
      return Math.round(((project.data.publishes ?? 0) * Math.max(0, to - from)) / week);
    },
  },
  Target: {
    contracts: (target, page, { now }) => connection(contractsOf(target, now), page),
  },
  Mutation: {
    createProject: (_, { input }, { world }) => {
      const reference = input.organization;
      const organization = world.organization(
        reference.byId != null
          ? { id: reference.byId }
          : { slug: reference.bySelector?.organizationSlug ?? '' },
      );
      if (!organization || !can(world, organization, 'project:create')) {
        throw new Error("Missing permission for performing 'project:create' on resource");
      }
      const slug = input.slug;
      const problem = slugProblem('Project', slug);
      if (problem) {
        return refused('Please check your input.', problem);
      }
      if (reservedSlugs.includes(slug)) {
        return refused('Slug is reserved', 'Slug is reserved');
      }
      if (world.projectsOf(organization).some(project => slugOf(project) === slug)) {
        return refused('Project slug is already taken');
      }
      const createdProject = world.addProject(organization, {
        slug,
        type: input.type,
        created: {},
        targets: firstTargets.map(target => ({ slug: target })),
      });
      return {
        ok: {
          createdProject,
          createdTargets: [...world.targetsOf(createdProject)],
          updatedOrganization: organization,
        },
        error: null,
      };
    },
  },
};
