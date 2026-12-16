import type { TargetNode, World } from '../world/world';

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
    world.projectsOf(organization).find(found => found.data.slug === selector?.projectSlug);
  return (
    project && world.targetsOf(project).find(found => found.data.slug === selector?.targetSlug)
  );
}

/** Every target the viewer can reach. */
export const everyTarget = (world: World): TargetNode[] =>
  world.organizations.flatMap(organization =>
    world.projectsOf(organization).flatMap(project => world.targetsOf(project)),
  );
