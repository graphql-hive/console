import type { Permission } from '../world/roles';
import type { OrganizationNode, World } from '../world/world';

/** Whether the viewer's role in an organization holds a permission. */
export const can = (world: World, organization: OrganizationNode, permission: Permission) =>
  world
    .membersOf(organization)
    .find(member => member.person === world.viewer)
    ?.role.data.permissions.includes(permission) === true;

/** Refuses what the viewer's role does not allow, as the API words it. */
export function allowed(
  world: World,
  organization: OrganizationNode,
  permission: Permission,
): void {
  if (!can(world, organization, permission)) {
    throw new Error(`Missing permission for performing '${permission}' on resource`);
  }
}
