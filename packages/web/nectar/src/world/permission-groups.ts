/** Where a permission applies. */
export type PermissionLevel = 'ORGANIZATION' | 'PROJECT' | 'TARGET' | 'SERVICE' | 'APP_DEPLOYMENT';

export type PermissionRecord = {
  id: string;
  title: string;
  description: string;
  dependsOn?: string;
  isReadOnly?: true;
  warning?: string;
};

export type PermissionGroup = {
  id: string;
  title: string;
  permissions: readonly PermissionRecord[];
};

/**
 * Every permission the API knows, by the level it applies at (`permissionsByLevel` in the API's
 * `auth/lib/authz.ts`). Copied by hand; `parity.spec.ts` fails when it falls behind.
 */
export const permissionLevels: Record<PermissionLevel, readonly string[]> = {
  ORGANIZATION: [
    'organization:describe',
    'organization:modifySlug',
    'organization:delete',
    'gitHubIntegration:modify',
    'slackIntegration:modify',
    'oidc:modify',
    'support:manageTickets',
    'billing:describe',
    'billing:update',
    'member:describe',
    'member:modify',
    'scim:provision',
    'project:create',
    'schemaLinting:modifyOrganizationRules',
    'auditLog:export',
    'auditLog:describe',
    'accessToken:modify',
    'personalAccessToken:modify',
  ],
  PROJECT: [
    'project:describe',
    'project:delete',
    'project:modifySettings',
    'alert:modify',
    'schemaLinting:modifyProjectRules',
    'target:create',
    'projectAccessToken:modify',
    'sharedSavedFilter:modify',
  ],
  TARGET: [
    'targetAccessToken:modify',
    'cdnAccessToken:modify',
    'target:delete',
    'target:modifySettings',
    'laboratory:describe',
    'laboratory:modify',
    'laboratory:modifyPreflightScript',
    'schema:compose',
    'usage:report',
    'traces:report',
    'schemaProposal:describe',
    'schemaProposal:modify',
    'schemaVersion:promote',
  ],
  SERVICE: [
    'schemaCheck:create',
    'schemaCheck:approve',
    'schemaVersion:publish',
    'schemaVersion:deleteService',
    'schema:push',
  ],
  APP_DEPLOYMENT: ['appDeployment:create', 'appDeployment:publish', 'appDeployment:retire'],
};

const levelsById = new Map(
  Object.entries(permissionLevels).flatMap(([level, ids]) =>
    ids.map(id => [id, level as PermissionLevel] as const),
  ),
);

export const levelOf = (permission: string): PermissionLevel =>
  levelsById.get(permission) ?? 'ORGANIZATION';

/**
 * The permissions a member role can hold, grouped and worded as the API has them
 * (`organization/lib/organization-member-permissions.ts`). Copied by hand; `parity.spec.ts` fails
 * when it falls behind.
 */
export const memberPermissionGroups = [
  {
    id: 'organization',
    title: 'Organization',
    permissions: [
      {
        id: 'organization:describe',
        title: 'View organization',
        description: 'Member can see the organization. Permission can not be modified.',
        isReadOnly: true,
      },
      {
        id: 'support:manageTickets',
        title: 'Access support tickets',
        description: 'Member can access, create and reply to support tickets.',
      },

      {
        id: 'accessToken:modify',
        title: 'Manage organization access tokens',
        description: 'Member can create and delete organization access tokens.',
        warning:
          'Granting a role the ability to manage members enables it to elevate its own permissions.',
      },
      {
        id: 'organization:modifySlug',
        title: 'Update organization slug',
        description: 'Member can modify the organization slug.',
      },
      {
        id: 'auditLog:export',
        title: 'Export audit log',
        description: 'Member can access and export the audit log.',
      },
      {
        id: 'organization:delete',
        title: 'Delete organization',
        description: 'Member can delete the Organization.',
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
        description: 'Member can invite users, update and assign roles.',
        dependsOn: 'member:describe',
        warning:
          'Granting a role the ability to manage members enables it to elevate its own permissions.',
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
    id: 'oidc',
    title: 'OpenID Connect',
    permissions: [
      {
        id: 'oidc:modify',
        title: 'Manage OpenID Connect integration',
        description: 'Member can connect, modify, and remove an OIDC provider to the connection.',
      },
    ],
  },
  {
    id: 'github',
    title: 'GitHub Integration',
    permissions: [
      {
        id: 'gitHubIntegration:modify',
        title: 'Manage GitHub integration',
        description:
          'Member can connect, modify, and remove access for the GitHub integration and repository access.',
      },
    ],
  },
  {
    id: 'slack',
    title: 'Slack Integration',
    permissions: [
      {
        id: 'slackIntegration:modify',
        title: 'Manage Slack integration',
        description:
          'Member can connect, modify, and remove access for the Slack integration and repository access.',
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
        description: 'Member can access the specified projects.',
        dependsOn: 'project:describe',
      },
      {
        id: 'project:modifySettings',
        title: 'Modify project settings',
        description: 'Member can access the specified projects.',
        dependsOn: 'project:describe',
      },
      {
        id: 'projectAccessToken:modify',
        title: 'Manage project access token',
        description: 'Create access tokens for performing actions within the project.',
        dependsOn: 'project:describe',
      },
    ],
  },
  {
    id: 'saved-filters',
    title: 'Saved Filters',
    permissions: [
      {
        id: 'sharedSavedFilter:modify',
        title: 'Manage shared saved filters',
        description:
          'Member can create, update, and delete shared saved filters. All members can manage their own private filters.',
        dependsOn: 'project:describe',
      },
    ],
  },
  {
    id: 'schema-linting',
    title: 'Schema Linting',
    permissions: [
      {
        id: 'schemaLinting:modifyOrganizationRules',
        title: 'Manage organization level schema linting',
        description: 'Member can view and modify the organization schema linting rules.',
      },
      {
        id: 'schemaLinting:modifyProjectRules',
        title: 'Manage project level schema linting',
        description: 'Member can view and modify the projects schema linting rules.',
        dependsOn: 'project:describe',
      },
    ],
  },
  {
    id: 'target',
    title: 'Target',
    permissions: [
      {
        id: 'target:create',
        title: 'Create target',
        description: 'Member can create new projects.',
        dependsOn: 'project:describe',
      },
      {
        id: 'target:delete',
        title: 'Delete target',
        description: 'Member can access the specified projects.',
        dependsOn: 'project:describe',
      },
      {
        id: 'target:modifySettings',
        title: 'Modify settings',
        description: 'Member can access the specified projects.',
        dependsOn: 'project:describe',
      },
      {
        id: 'alert:modify',
        title: 'Modify alerts',
        description: 'Can create alerts for schema versions.',
        dependsOn: 'project:describe',
      },
      {
        id: 'targetAccessToken:modify',
        title: 'Manage registry access tokens',
        description: 'Allow managing access tokens for CLI and Usage Reporting.',
        dependsOn: 'project:describe',
      },
      {
        id: 'cdnAccessToken:modify',
        title: 'Manage CDN access tokens',
        description: 'Allow managing access tokens for the CDN.',
        dependsOn: 'project:describe',
      },
    ],
  },
  {
    id: 'laboratory',
    title: 'Laboratory',
    permissions: [
      {
        id: 'laboratory:describe',
        title: 'View laboratory',
        description: 'Member can access the laboratory, view and execute GraphQL documents.',
        dependsOn: 'project:describe',
      },
      {
        id: 'laboratory:modify',
        title: 'Modify laboratory',
        description:
          'Member can create, delete and update collections and documents in the laboratory.',
        dependsOn: 'laboratory:describe',
      },
      {
        id: 'laboratory:modifyPreflightScript',
        title: 'Modify the laboratory preflight script',
        description: 'Member can update the laboratory preflight script.',
        dependsOn: 'laboratory:describe',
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
  {
    id: 'schema-proposals',
    title: 'Schema Proposals',
    permissions: [
      {
        id: 'schemaProposal:describe',
        title: 'View schema proposals',
        description: 'Member can view schema proposals and their content',
        dependsOn: 'project:describe',
      },
      {
        id: 'schemaProposal:modify',
        title: 'Modify schema proposals',
        description:
          'Member can create, approve, cancel, or edit the contents of schema proposals.',
        dependsOn: 'project:describe',
      },
    ],
  },
  {
    id: 'cli-actions',
    title: 'CLI/API Actions',
    permissions: [
      {
        id: 'personalAccessToken:modify',
        title: 'Manage personal access tokens',
        description: 'Member can create and use personal access tokens.',
      },
      {
        id: 'schema:compose',
        title: 'Compose schema',
        description: 'Allow using "hive dev" command for local composition.',
        dependsOn: 'personalAccessToken:modify',
      },
      {
        id: 'schemaCheck:create',
        title: 'Check schema/service/subgraph',
        description: 'Grant access to run checks for services/schemas.',
        dependsOn: 'personalAccessToken:modify',
      },
      {
        id: 'schemaVersion:publish',
        title: 'Publish schema/service/subgraph',
        description: 'Grant access to publish services/schemas.',
        dependsOn: 'personalAccessToken:modify',
      },
      {
        id: 'schema:push',
        title: 'Push schema/service/subgraph',
        description: 'Grant access to push schema revisions for later publication.',
        dependsOn: 'personalAccessToken:modify',
      },
      {
        id: 'schemaVersion:deleteService',
        title: 'Delete service',
        description: 'Deletes a service from the schema registry.',
        dependsOn: 'personalAccessToken:modify',
      },
      {
        id: 'schemaVersion:promote',
        title: 'Promote a schema version.',
        description: 'Promote a schema version within the same project.',
        dependsOn: 'personalAccessToken:modify',
      },
      {
        id: 'appDeployment:create',
        title: 'Create app deployment',
        description: 'Grant access to creating app deployments.',
        dependsOn: 'personalAccessToken:modify',
      },
      {
        id: 'appDeployment:publish',
        title: 'Publish app deployment',
        description: 'Grant access to publishing app deployments.',
        dependsOn: 'personalAccessToken:modify',
      },
      {
        id: 'appDeployment:retire',
        title: 'Retire app deployment',
        description: 'Grant access to retring app deployments.',
        dependsOn: 'personalAccessToken:modify',
      },
      {
        id: 'usage:report',
        title: 'Report usage data',
        description: 'Grant access to report usage data.',
        dependsOn: 'personalAccessToken:modify',
      },
      {
        id: 'traces:report',
        title: 'Report OTEL traces',
        description: 'Grant access to reporting traces.',
        dependsOn: 'personalAccessToken:modify',
      },
    ],
  },
] as const satisfies readonly PermissionGroup[];

/**
 * The permissions an access token can be given, in the groups the API shows them in
 * (`organization-access-token-permissions.ts`). Copied whole; `parity.spec.ts` fails when it falls
 * behind.
 */
export const accessTokenPermissionGroups = [
  {
    id: 'organization',
    title: 'Organization',
    permissions: [
      {
        id: 'organization:describe',
        title: 'Describe organization',
        description: 'Fetch information about the specified organization.',
      },
    ],
  },
  {
    id: 'members',
    title: 'Members',
    permissions: [
      {
        id: 'member:describe',
        title: 'Describe members',
        description: 'Fetch information about organization members.',
      },

      {
        id: 'member:modify',
        title: 'Manage members',
        description: 'Manage users, roles, and invites.',
        dependsOn: 'member:describe',
      },
    ],
  },
  {
    id: 'access-tokens',
    title: 'Access Tokens',
    permissions: [
      {
        id: 'accessToken:modify',
        title: 'Manage access tokens',
        description: 'Fetch, create and delete access tokens.',
      },
    ],
  },
  {
    id: 'scim',
    title: 'SCIM',
    permissions: [
      {
        id: 'scim:provision',
        title: 'Provision users and groups',
        description: 'Provision organization users and groups through SCIM.',
      },
    ],
  },
  {
    id: 'audit-log',
    title: 'Audit Log',
    permissions: [
      {
        id: 'auditLog:describe',
        title: 'Describe audit log',
        description: 'Read the organization audit log through the audit log API (SIEM ingestion).',
      },
    ],
  },
  {
    id: 'project',
    title: 'Project',
    permissions: [
      {
        id: 'project:describe',
        title: 'Describe project',
        description: 'Fetch information about the specified projects.',
      },
      {
        id: 'project:create',
        title: 'Create project',
        description: 'Create new projects.',
      },
      {
        id: 'project:delete',
        title: 'Delete project',
        description: 'Delete projects.',
        dependsOn: 'project:describe',
      },
      {
        id: 'project:modifySettings',
        title: 'Modify Settings',
        description: 'Modify the project settings.',
        dependsOn: 'project:describe',
      },
    ],
  },
  {
    id: 'target',
    title: 'Target',
    permissions: [
      {
        id: 'target:create',
        title: 'Create target',
        description: 'Create new targets.',
      },
      {
        id: 'target:delete',
        title: 'Delete target',
        description: 'Delete targets',
      },
      {
        id: 'target:modifySettings',
        title: 'Modify settings',
        description:
          'Member can modify settings such as the conditional breaking change configuration.',
      },
      {
        id: 'cdnAccessToken:modify',
        title: 'Manage CDN access tokens',
        description: 'Allow managing access tokens for the CDN.',
      },
      {
        id: 'schemaProposal:modify',
        title: 'Create and edit schema proposals',
        description: 'Allow managing schema proposals.',
      },
      {
        id: 'schemaProposal:describe',
        title: 'View schema proposals',
        description: 'Allow viewing schema proposals and adding comments.',
      },
    ],
  },
  {
    id: 'usage-reporting',
    title: 'Usage Reporting and Tracing',
    permissions: [
      {
        id: 'usage:report',
        title: 'Report usage data',
        description: 'Grant access to report usage data.',
      },
      {
        id: 'traces:report',
        title: 'Report OTEL traces',
        description: 'Grant access to reporting traces.',
      },
    ],
  },
  {
    id: 'services',
    title: 'Schema Registry',
    permissions: [
      {
        id: 'schema:compose',
        title: 'Compose schema',
        description: 'Allow using "hive dev" command for local composition.',
      },
      {
        id: 'schemaCheck:create',
        title: 'Check schema/service/subgraph',
        description: 'Grant access to run checks for services/schemas.',
      },
      {
        id: 'schemaVersion:publish',
        title: 'Publish schema/service/subgraph',
        description: 'Grant access to publish services/schemas.',
      },
      {
        id: 'schema:push',
        title: 'Push schema/service/subgraph',
        description: 'Grant access to push schema revisions for later publication.',
      },
      {
        id: 'schemaVersion:promote',
        title: 'Promote a schema version.',
        description: 'Promote a schema version within the same project.',
      },
      {
        id: 'schemaVersion:deleteService',
        title: 'Delete service',
        description: 'Deletes a service from the schema registry.',
      },
      {
        id: 'schemaCheck:approve',
        title: 'Approve schema check',
        description: 'Grant access to approve failed schema checks.',
      },
    ],
  },
  {
    id: 'app-deployments',
    title: 'App Deployments',
    permissions: [
      {
        id: 'appDeployment:create',
        title: 'Create app deployment',
        description: 'Grant access to creating app deployments.',
      },
      {
        id: 'appDeployment:publish',
        title: 'Publish app deployment',
        description: 'Grant access to publishing app deployments.',
      },
      {
        id: 'appDeployment:retire',
        title: 'Retire app deployment',
        description: 'Grant access to retring app deployments.',
      },
    ],
  },
] as const satisfies readonly PermissionGroup[];
