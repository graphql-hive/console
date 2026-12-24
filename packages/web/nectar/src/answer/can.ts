import { GraphQLError } from 'graphql';
import { levelOf } from '../world/permission-groups';
import type { Permission } from '../world/roles';
import { groupsOf, provisionOf } from '../world/sso';
import type { Assignment } from '../world/types';
import type { OrganizationNode, ProjectNode, TargetNode, World } from '../world/world';

/** Where a permission is asked for. A narrower place is held to the member's assignments. */
export type Place = OrganizationNode | ProjectNode | TargetNode;

type Grant = { permissions: readonly string[]; assigned?: readonly Assignment[] };

const organizationOf = (place: Place): OrganizationNode =>
  'project' in place
    ? place.project.organization
    : 'organization' in place
      ? place.organization
      : place;

/**
 * What the viewer holds in an organization, as the API's session works it out: nothing once the
 * identity provider turned them off, everything for the owner, the mapped roles of their groups
 * when SCIM manages them, and otherwise their own role on the projects it was given.
 */
function grantsOf(world: World, organization: OrganizationNode): readonly Grant[] | 'everything' {
  const viewer = world.viewer;
  const member = world.membersOf(organization).find(one => one.person === viewer);
  const provisioned = provisionOf(viewer);
  const managed = provisioned !== undefined && !provisioned.pending;
  if (!member || (managed && provisioned.disabled)) {
    return [];
  }
  if (member.data.owner) {
    return 'everything';
  }
  if (managed) {
    return groupsOf(world, organization)
      .filter(group => group.data.members.includes(viewer.key))
      .flatMap(group => group.mappings)
      .map(mapping => ({
        permissions: mapping.role.data.permissions,
        assigned: mapping.assigned,
      }));
  }
  return [{ permissions: member.role.data.permissions, assigned: member.assigned }];
}

function reaches(grant: Grant, permission: Permission, place: Place): boolean {
  if (!grant.permissions.includes(permission)) {
    return false;
  }
  const level = levelOf(permission);
  if (level === 'ORGANIZATION' || !grant.assigned) {
    return true;
  }
  if ('project' in place) {
    const given = grant.assigned.find(one => one.project === place.project.data.slug);
    return (
      given !== undefined &&
      (level === 'PROJECT' || !given.targets || given.targets.includes(place.data.slug))
    );
  }
  if ('organization' in place) {
    const given = grant.assigned.find(one => one.project === place.data.slug);
    return (
      given !== undefined && (level === 'PROJECT' || !given.targets || given.targets.length > 0)
    );
  }
  // Asked on the organization as a whole, which only an assignment to all of it reaches.
  return false;
}

/** Whether the viewer may do something to an organization, a project or a target. */
export function can(world: World, place: Place, permission: Permission): boolean {
  const grants = grantsOf(world, organizationOf(place));
  return grants === 'everything' || grants.some(grant => reaches(grant, permission, place));
}

/** The error the API answers with when the viewer may not do something, worded and coded as it is there. */
export const noAccess = (permission: string) =>
  new GraphQLError(
    `No access (reason: "Missing permission for performing '${permission}' on resource")`,
    { extensions: { code: 'UNAUTHORISED' } },
  );

/** Refuses what the viewer may not do. */
export function allowed(world: World, place: Place, permission: Permission): void {
  if (!can(world, place, permission)) {
    throw noAccess(permission);
  }
}

/** The projects of an organization the viewer may see, as the API lists them. */
export const visibleProjects = (world: World, organization: OrganizationNode): ProjectNode[] =>
  world.projectsOf(organization).filter(project => can(world, project, 'project:describe'));
