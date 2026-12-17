import type { Resolvers } from '../__generated__/types';
import { can } from '../answer/can';
import { connection } from '../answer/connection';
import { withinRetention } from '../answer/retention';
import { idOf } from '../world/ids';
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
    contracts: (target, page, { now }) =>
      connection(
        (target.data.contracts ?? []).map(contract => ({
          id: idOf('contract', target.id, contract.name),
          contractName: contract.name,
          createdAt: ago(now, contract.created),
          includeTags: contract.include ? [...contract.include] : null,
          excludeTags: contract.exclude ? [...contract.exclude] : null,
          removeUnreachableTypesFromPublicApiSchema: !contract.keepUnreachable,
          target,
        })),
        page,
      ),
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
      // The API's own rules and words (`project/validation.ts`, `project-store.ts`).
      const problem =
        slug.length === 0
          ? 'Project slug is required'
          : slug.length > 50
            ? 'Slug must be at most 50 characters long'
            : !/^[a-z0-9-]+$/.test(slug)
              ? 'Slug can only contain lowercase letters, numbers and dashes'
              : slug === 'view'
                ? "Slug can't be 'view'"
                : null;
      if (problem) {
        return refused('Please check your input.', problem);
      }
      if (world.projectsOf(organization).some(project => project.data.slug === slug)) {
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
