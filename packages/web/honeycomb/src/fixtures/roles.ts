export type RolePermission = {
  id: string;
  title: string;
  description: string;
  /** One the person's own role can't give. */
  locked?: boolean;
};

export const rolePermissions: RolePermission[] = [
  {
    id: 'schema-check',
    title: 'Run schema checks',
    description: 'Check a schema against a target before publishing.',
  },
  {
    id: 'schema-approve',
    title: 'Approve failed checks',
    description: 'Let a check with breaking changes through.',
  },
  {
    id: 'schema-publish',
    title: 'Publish schemas',
    description: 'Publish a new schema version to a target.',
  },
  {
    id: 'members-invite',
    title: 'Invite members',
    description: 'Send invitations to this organization.',
  },
  {
    id: 'billing-manage',
    title: 'Manage billing',
    description: 'Change the plan and payment details.',
    locked: true,
  },
];

export const reservedRoleNames = ['Admin', 'Viewer'];
