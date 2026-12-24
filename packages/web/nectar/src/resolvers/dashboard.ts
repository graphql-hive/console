import type { DashboardBlockInput, Resolvers } from '../__generated__/types';
import { visibleProjects } from '../answer/can';
import { withinRetention } from '../answer/retention';
import { defaultBlocks, layoutOf, setLayout, systemKind, type BlockNode } from '../world/dashboard';
import { idOf, nextOf } from '../world/ids';
import { bucketCount, durationsFrom, trafficOf } from '../world/traffic';
import type { OrganizationNode, TargetNode, World } from '../world/world';

type Reference = { byId?: string | null; bySelector?: { organizationSlug: string } | null };

const organizationBy = (world: World, reference: Reference) =>
  world.organizations.find(one =>
    reference.byId != null
      ? one.id === reference.byId
      : one === world.organization({ slug: reference.bySelector?.organizationSlug ?? '' }),
  );

const targetsOf = (world: World, organization: OrganizationNode): TargetNode[] =>
  visibleProjects(world, organization).flatMap(project => world.targetsOf(project));

function dashboardOf(world: World, organization: OrganizationNode) {
  const own = layoutOf(world.viewer, organization);
  return {
    isDefault: own === undefined,
    blocks: own ?? defaultBlocks(organization, targetsOf(world, organization)[0]),
  };
}

const refused = (message: string) => ({ ok: null, error: { message } });
const everything = () => true;

function blockFrom(
  world: World,
  organization: OrganizationNode,
  input: DashboardBlockInput,
): BlockNode {
  const target = input.targetId == null ? undefined : world.target({ id: input.targetId });
  const project =
    target?.project ??
    (input.projectId == null ? undefined : world.project({ id: input.projectId }));
  const here = project?.organization === organization;
  return {
    id:
      input.id ??
      idOf('dashboard-block', organization.id, world.viewer.key, String(nextOf('dashboard-added'))),
    kind: input.kind,
    size: input.size,
    style: input.style,
    project: here ? project : undefined,
    target: here ? target : undefined,
    settings: input.settings ?? undefined,
  };
}

export const dashboardResolvers: Resolvers = {
  Organization: {
    viewerDashboard: (organization, _args, { world }) => dashboardOf(world, organization),
    usageSummary: (organization, { period }, { world, now }) => {
      const from = new Date(period.from).getTime();
      const to = new Date(period.to).getTime();
      withinRetention(organization, from, now);
      let totalRequests = 0;
      let totalFailures = 0;
      // An operation counts once for its project, when a target of it ran it in the period.
      const operations = new Set<string>();
      let buckets = new Float64Array(bucketCount);
      for (const target of targetsOf(world, organization)) {
        const traffic = trafficOf(target, now);
        totalRequests += traffic.requests(everything, from, to);
        totalFailures += traffic.failures(everything, from, to);
        for (const hash of new Set(traffic.atoms.map(atom => atom.hash))) {
          const key = `${target.project.id}/${hash}`;
          if (!operations.has(key) && traffic.requests(atom => atom.hash === hash, from, to) > 0) {
            operations.add(key);
          }
        }
        const counted = traffic.buckets(everything, from, to);
        buckets = buckets.map((count, index) => count + (counted[index] ?? 0));
      }
      return {
        totalRequests: Math.round(totalRequests),
        totalFailures: Math.round(totalFailures),
        totalOperations: operations.size,
        duration: durationsFrom(buckets),
      };
    },
  },
  DashboardBlock: {
    project: block => block.project ?? null,
    target: block => block.target ?? null,
    settings: block => block.settings ?? null,
  },
  Mutation: {
    updateViewerDashboard: (_, { input }, { world }) => {
      const organization = organizationBy(world, input.organization);
      if (!organization) {
        return refused('Organization not found.');
      }
      if (input.blocks.filter(block => block.kind === systemKind).length !== 1) {
        return refused('A dashboard keeps its Needs attention block, once.');
      }
      const ids = input.blocks.flatMap(block => block.id ?? []);
      if (new Set(ids).size !== ids.length) {
        return refused('Two blocks have the same id.');
      }
      setLayout(
        world.viewer,
        organization,
        input.blocks.map(block => blockFrom(world, organization, block)),
      );
      return { ok: { dashboard: dashboardOf(world, organization) }, error: null };
    },
    resetViewerDashboard: (_, { input }, { world }) => {
      const organization = organizationBy(world, input.organization);
      if (!organization) {
        return refused('Organization not found.');
      }
      setLayout(world.viewer, organization, undefined);
      return { ok: { dashboard: dashboardOf(world, organization) }, error: null };
    },
  },
};
