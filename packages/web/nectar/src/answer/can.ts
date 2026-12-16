import type { Permission } from '../world/roles';
import type { OrganizationNode, World } from '../world/world';

/** Whether the viewer's role in an organization holds a permission. */
export const can = (world: World, organization: OrganizationNode, permission: Permission) =>
  world
    .membersOf(organization)
    .find(member => member.person === world.viewer)
    ?.role.data.permissions.includes(permission) === true;
