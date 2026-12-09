// Hive's organization permissions as a role form groups them: a part of the real list, with the
// wording of Figma's Role creation flow where it draws a row.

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

export const permissionGroups: PermissionGroupEntry[] = [
  {
    id: 'organization',
    title: 'Organization',
    permissions: [
      {
        id: 'organization:describe',
        title: 'View organization',
        description: 'Always allowed. Every member can see the organization.',
        readOnly: true,
      },
      {
        id: 'support:manageTickets',
        title: 'Access support tickets',
        description: 'Member can access, create and reply to support tickets.',
      },
      {
        id: 'auditLog:export',
        title: 'Export audit log',
        description: 'Member can access and export the audit log.',
      },
      {
        id: 'accessToken:modify',
        title: 'Manage organization access tokens',
        description: 'Member can create and delete organization access tokens.',
      },
      {
        id: 'organization:modifySlug',
        title: 'Update organization slug',
        description: 'Member can modify the organization slug.',
      },
      {
        id: 'organization:delete',
        title: 'Delete organization',
        description: 'Member can delete the organization.',
        locked: true,
      },
    ],
  },
  {
    id: 'members',
    title: 'Members',
    permissions: [
      {
        id: 'member:describe',
        title: 'View members',
        description: 'Member can access the organization member overview.',
      },
      {
        id: 'member:modify',
        title: 'Manage members',
        description:
          'Member can invite users, update and assign roles. A role with this can raise its own permissions.',
        dependsOn: 'member:describe',
      },
    ],
  },
  {
    id: 'billing',
    title: 'Billing',
    permissions: [
      {
        id: 'billing:describe',
        title: 'View billing',
        description: 'Member can view the billing information.',
      },
      {
        id: 'billing:update',
        title: 'Update billing',
        description: 'Member can change the organization plan.',
        dependsOn: 'billing:describe',
      },
    ],
  },
  {
    id: 'project',
    title: 'Project',
    permissions: [
      {
        id: 'project:create',
        title: 'Create project',
        description: 'Member can create new projects.',
      },
      {
        id: 'project:describe',
        title: 'View project',
        description: 'Member can access the specified projects.',
      },
      {
        id: 'project:delete',
        title: 'Delete project',
        description: 'Member can delete the specified projects.',
        dependsOn: 'project:describe',
      },
      {
        id: 'project:modifySettings',
        title: 'Modify project settings',
        description: 'Member can change the settings of the specified projects.',
        dependsOn: 'project:describe',
      },
      {
        id: 'projectAccessToken:modify',
        title: 'Manage project access token',
        description: 'Create access tokens for performing actions within the project.',
        dependsOn: 'project:describe',
      },
      {
        id: 'target:create',
        title: 'Create target',
        description: 'Member can create new targets.',
        dependsOn: 'project:describe',
      },
      {
        id: 'target:delete',
        title: 'Delete target',
        description: 'Member can delete the specified targets.',
        dependsOn: 'project:describe',
      },
      {
        id: 'target:modifySettings',
        title: 'Modify target settings',
        description: 'Member can change the settings of the specified targets.',
        dependsOn: 'project:describe',
      },
      {
        id: 'alert:modify',
        title: 'Modify alerts',
        description: 'Can create alerts for schema versions.',
        dependsOn: 'project:describe',
      },
    ],
  },
  {
    id: 'schema-checks',
    title: 'Schema Checks',
    permissions: [
      {
        id: 'schemaCheck:approve',
        title: 'Approve schema check',
        description: 'Member can approve failed schema checks.',
        dependsOn: 'project:describe',
      },
    ],
  },
];

export const reservedRoleNames = ['Admin', 'Viewer'];

/** What Schema reviewer allows. */
export const schemaReviewerAllowed = [
  'organization:describe',
  'member:describe',
  'project:describe',
  'schemaCheck:approve',
];
