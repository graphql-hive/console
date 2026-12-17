import { slugOf } from '../world/slugs';
import type { ProjectNode, TargetNode, World } from '../world/world';

type TargetReference = {
  byId?: string | null;
  bySelector?: { organizationSlug: string; projectSlug: string; targetSlug: string } | null;
};

/** The target an API reference names, by id or by its three slugs. */
export function targetBy(world: World, reference: TargetReference): TargetNode | undefined {
  if (reference.byId != null) {
    return world.target({ id: reference.byId });
  }
  const selector = reference.bySelector;
  const organization = world.organization({ slug: selector?.organizationSlug ?? '' });
  const project =
    organization &&
    world.projectsOf(organization).find(found => slugOf(found) === selector?.projectSlug);
  return project && world.targetsOf(project).find(found => slugOf(found) === selector?.targetSlug);
}

/** Every target the viewer can reach. */
export const everyTarget = (world: World): TargetNode[] =>
  world.organizations.flatMap(organization =>
    world.projectsOf(organization).flatMap(project => world.targetsOf(project)),
  );

type ProjectReference = {
  byId?: string | null;
  bySelector?: { organizationSlug: string; projectSlug: string } | null;
};

/** The project an API reference names, by id or by its two slugs. */
export function projectBy(world: World, reference: ProjectReference): ProjectNode | undefined {
  if (reference.byId != null) {
    return world.project({ id: reference.byId });
  }
  const organization = world.organization({ slug: reference.bySelector?.organizationSlug ?? '' });
  return (
    organization &&
    world
      .projectsOf(organization)
      .find(found => slugOf(found) === reference.bySelector?.projectSlug)
  );
}
