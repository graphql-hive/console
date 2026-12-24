import type { ResourceAssignmentInput } from '../__generated__/types';
import { slugOf } from '../world/slugs';
import type { Assignment } from '../world/types';
import type { OrganizationNode, World } from '../world/world';

/** A written assignment in the API's shape. Services and app deployments are always all of them. */
export function resources(
  world: World,
  organization: OrganizationNode,
  assigned?: readonly Assignment[],
) {
  if (!assigned) {
    return { mode: 'ALL' as const, projects: null };
  }
  const everything = { mode: 'ALL' as const };
  return {
    mode: 'GRANULAR' as const,
    projects: assigned.flatMap(one => {
      const project = world.projectsOf(organization).find(found => found.data.slug === one.project);
      if (!project) {
        return [];
      }
      const targets = world
        .targetsOf(project)
        .filter(target => one.targets?.includes(target.data.slug));
      return [
        {
          projectId: project.id,
          project,
          targets: one.targets
            ? {
                mode: 'GRANULAR' as const,
                targets: targets.map(target => ({
                  targetId: target.id,
                  target,
                  services: { ...everything, services: null },
                  appDeployments: { ...everything, appDeployments: null },
                })),
              }
            : { ...everything, targets: null },
        },
      ];
    }),
  };
}

/** What a form sends, as the world writes an assignment. */
export function written(
  world: World,
  input: ResourceAssignmentInput | null | undefined,
): readonly Assignment[] | undefined {
  if (!input || input.mode === 'ALL') {
    return undefined;
  }
  return (input.projects ?? []).flatMap(one => {
    const project = world.project({ id: one.projectId });
    if (!project) {
      return [];
    }
    const targets = world.targetsOf(project);
    return [
      {
        project: project.data.slug,
        targets:
          one.targets.mode === 'ALL'
            ? undefined
            : (one.targets.targets ?? []).flatMap(
                target => targets.find(found => found.id === target.targetId)?.data.slug ?? [],
              ),
      },
    ];
  });
}

const both = <Item>(a: readonly Item[] | undefined, b: readonly Item[] | undefined) =>
  a && b ? a.filter(item => b.includes(item)) : (a ?? b);

/** What two assignments both reach, as the API narrows a personal token to its member. */
export function intersect(
  a: readonly Assignment[] | undefined,
  b: readonly Assignment[] | undefined,
): readonly Assignment[] | undefined {
  if (!a || !b) {
    return a ?? b;
  }
  return a.flatMap(one => {
    const other = b.find(found => found.project === one.project);
    return other ? [{ project: one.project, targets: both(one.targets, other.targets) }] : [];
  });
}

export type ResourceIds = Record<
  'ORGANIZATION' | 'PROJECT' | 'TARGET' | 'SERVICE' | 'APP_DEPLOYMENT',
  string[]
>;

/** An assignment as the resource ids the API lists for each level, in its spelling. */
export function resourceIds(
  organization: OrganizationNode,
  assigned: readonly Assignment[] | undefined,
): ResourceIds {
  const base = slugOf(organization);
  if (!assigned) {
    return {
      ORGANIZATION: [base],
      PROJECT: [`${base}/*`],
      TARGET: [`${base}/*/*`],
      SERVICE: [`${base}/*/*/service/*`],
      APP_DEPLOYMENT: [`${base}/*/*/appDeployment/*`],
    };
  }
  const ids: ResourceIds = {
    ORGANIZATION: [base],
    PROJECT: [],
    TARGET: [],
    SERVICE: [],
    APP_DEPLOYMENT: [],
  };
  for (const one of assigned) {
    const project = `${base}/${one.project}`;
    ids.PROJECT.push(project);
    if (!one.targets) {
      ids.TARGET.push(`${project}/*`);
      ids.SERVICE.push(`${project}/service/*`);
      ids.APP_DEPLOYMENT.push(`${project}/appDeployment/*`);
      continue;
    }
    for (const target of one.targets) {
      ids.TARGET.push(`${project}/${target}`);
      ids.APP_DEPLOYMENT.push(`${project}/${target}/appDeployment/*`);
      ids.SERVICE.push(`${project}/${target}/services/*`);
    }
  }
  return ids;
}
