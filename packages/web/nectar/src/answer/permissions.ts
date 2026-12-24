import { levelOf, type PermissionGroup, type PermissionRecord } from '../world/permission-groups';
import type { OrganizationNode } from '../world/world';

/** Whether an organization has what a permission is about turned on. */
export const offered = (organization: OrganizationNode, id: string) =>
  !(id.startsWith('traces:') && !organization.data.tracing) &&
  !(id.startsWith('scim:provision') && !organization.data.scim);

/** A permission in the shape the API answers one. */
export const permissionAnswer = (permission: PermissionRecord, assignable = true) => ({
  id: permission.id,
  title: permission.title,
  description: permission.description,
  dependsOnId: permission.dependsOn ?? null,
  isReadOnly: permission.isReadOnly === true,
  warning: permission.warning ?? null,
  level: levelOf(permission.id),
  isAssignableByViewer: assignable,
});

/** The groups of permissions an organization offers, without what it has turned off. */
export const permissionGroupsFor = (
  organization: OrganizationNode,
  groups: readonly PermissionGroup[],
  keep: (id: string) => boolean = () => true,
  assignable: (id: string) => boolean = () => true,
) =>
  groups
    .map(group => ({
      id: group.id,
      title: group.title,
      permissions: group.permissions
        .filter(permission => offered(organization, permission.id) && keep(permission.id))
        .map(permission => permissionAnswer(permission, assignable(permission.id))),
    }))
    .filter(group => group.permissions.length > 0);
