import type { RolePermissionGroup } from '../components/forms/role-form/role-form';

export type PermissionEntry = {
  id: string;
  title: string;
  description: string;
  /** Always allowed and never changed. */
  readOnly?: boolean;
  /** One the viewer's own role can't give. */
  locked?: boolean;
  /** The permission that has to be allowed first. */
  dependsOn?: string;
};

export type PermissionGroupEntry = { id: string; title: string; permissions: PermissionEntry[] };

type Wording = {
  allowed: (on: number, of: number) => string;
  needs: (permission: string) => string;
  /** Why a locked permission is off, where the form says it on the row. */
  locked?: string;
};

/** A form's permission groups for what is allowed now: counts, what is off, and why. */
export function permissionGroupsFor(
  groups: readonly PermissionGroupEntry[],
  allowed: readonly string[],
  text: Wording,
): (RolePermissionGroup & { on: number })[] {
  const every = groups.flatMap(group => group.permissions);
  return groups.map(group => {
    const on = group.permissions.filter(entry => allowed.includes(entry.id)).length;
    return {
      id: group.id,
      title: group.title,
      on,
      meta: text.allowed(on, group.permissions.length),
      permissions: group.permissions.map(entry => {
        const needs =
          entry.dependsOn && !allowed.includes(entry.dependsOn)
            ? every.find(other => other.id === entry.dependsOn)
            : undefined;
        return {
          id: entry.id,
          title: entry.title,
          description: entry.locked && text.locked ? text.locked : entry.description,
          allowed: allowed.includes(entry.id),
          disabled: entry.readOnly || entry.locked || needs !== undefined,
          reason: needs ? text.needs(needs.title) : undefined,
        };
      }),
    };
  });
}

/** Turns a permission on, or off together with what needs it. */
export function withPermission(
  groups: readonly PermissionGroupEntry[],
  allowed: readonly string[],
  id: string,
  on: boolean,
): string[] {
  const every = groups.flatMap(group => group.permissions);
  return on
    ? [...allowed, id]
    : allowed.filter(
        other => other !== id && every.find(entry => entry.id === other)?.dependsOn !== id,
      );
}
