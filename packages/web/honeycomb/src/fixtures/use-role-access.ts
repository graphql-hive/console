import { useState } from 'react';
import type { AccessGrant } from '../components/forms/access-list/access-list';
import type {
  AccessScope,
  RoleAccessProps,
} from '../components/forms/role-access/role-access-fields';
import {
  accessListLabels,
  membership,
  roleDescription,
  roleOptions,
  selectedAccess,
} from './membership';
import { useAccessFinder } from './use-access-finder';

const text = membership.roleFields;

export type RoleAccessStart = { startRole?: string; access?: AccessScope };

/** Holds a role, where it applies and the access finder, as the app would. */
export function useRoleAccess({
  startRole,
  access: startAccess = 'all',
}: RoleAccessStart): RoleAccessProps {
  const [role, setRole] = useState(startRole);
  const [access, setAccess] = useState<AccessScope>(startAccess);
  const [grants, setGrants] = useState<readonly AccessGrant[]>(
    startAccess === 'selected' ? selectedAccess : [],
  );
  const finder = useAccessFinder(grant =>
    setGrants(now => [...now.filter(other => other.id !== grant.id), grant]),
  );

  return {
    role: {
      label: text.role,
      value: role,
      onValueChange: setRole,
      options: roleOptions,
      help: roleDescription(role),
    },
    access: {
      label: text.access,
      value: access,
      onValueChange: setAccess,
      options: text.options,
      help: text.help[access],
      list: {
        items: grants,
        // The pencil opens the finder; a real one would open it on that line's project.
        onEdit: () => finder.onOpenChange(true),
        onRemove: id => setGrants(now => now.filter(grant => grant.id !== id)),
        finder,
        labels: accessListLabels,
      },
    },
  };
}
