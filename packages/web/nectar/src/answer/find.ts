import { slugOf } from '../world/slugs';
import type { ProjectNode, TargetNode, World } from '../world/world';
import { can, visibleProjects } from './can';

type TargetReference = {
  byId?: string | null;
  bySelector?: { organizationSlug: string; projectSlug: string; targetSlug: string } | null;
};

/** The target an API reference names, by id or by its three slugs, when the viewer may see it. */
export function targetBy(world: World, reference: TargetReference): TargetNode | undefined {
  if (reference.byId != null) {
    const target = world.target({ id: reference.byId });
    return target && can(world, target.project, 'project:describe') ? target : undefined;
  }
  const selector = reference.bySelector;
  const organization = world.organization({ slug: selector?.organizationSlug ?? '' });
  const project =
    organization &&
    visibleProjects(world, organization).find(found => slugOf(found) === selector?.projectSlug);
  return project && world.targetsOf(project).find(found => slugOf(found) === selector?.targetSlug);
}

/** Every target the viewer can reach. */
export const everyTarget = (world: World): TargetNode[] =>
  world.organizations.flatMap(organization =>
    visibleProjects(world, organization).flatMap(project => world.targetsOf(project)),
  );

type ProjectReference = {
  byId?: string | null;
  bySelector?: { organizationSlug: string; projectSlug: string } | null;
};

/** The project an API reference names, by id or by its two slugs, when the viewer may see it. */
export function projectBy(world: World, reference: ProjectReference): ProjectNode | undefined {
  if (reference.byId != null) {
    const project = world.project({ id: reference.byId });
    return project && can(world, project, 'project:describe') ? project : undefined;
  }
  const organization = world.organization({ slug: reference.bySelector?.organizationSlug ?? '' });
  return (
    organization &&
    visibleProjects(world, organization).find(
      found => slugOf(found) === reference.bySelector?.projectSlug,
    )
  );
}
