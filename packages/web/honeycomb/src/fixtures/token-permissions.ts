import type { PermissionGroupEntry } from './permission-groups';

// Hive's access token permissions, as the API groups them. Figma's wording where it draws a row.
export const tokenPermissionGroups: PermissionGroupEntry[] = [
  {
    id: 'organization',
    title: 'Organization',
    permissions: [
      {
        id: 'organization:describe',
        title: 'Describe organization',
        description: 'Lets the token fetch information about the organization.',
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
        description: 'Lets the token see who is in the organization.',
      },
      {
        id: 'member:modify',
        title: 'Manage members',
        description: 'Lets the token manage users, roles and invitations.',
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
        description: 'Lets the token fetch, create and delete access tokens.',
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
        description: 'Lets the token provision organization users and groups through SCIM.',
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
        description: 'Lets the token read the organization audit log through the audit log API.',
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
        description: 'Lets the token fetch information about the projects it reaches.',
      },
      {
        id: 'project:create',
        title: 'Create project',
        description: 'Lets the token create projects.',
      },
      {
        id: 'project:delete',
        title: 'Delete project',
        description: 'Lets the token delete projects.',
        dependsOn: 'project:describe',
      },
      {
        id: 'project:modifySettings',
        title: 'Modify settings',
        description: 'Lets the token change project settings.',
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
        description: 'Lets the token create targets.',
      },
      {
        id: 'target:delete',
        title: 'Delete target',
        description: 'Lets the token delete targets.',
      },
      {
        id: 'target:modifySettings',
        title: 'Modify settings',
        description: 'Lets the token change target settings.',
      },
      {
        id: 'cdnAccessToken:modify',
        title: 'Manage CDN access tokens',
        description: 'Lets the token manage access tokens for the CDN.',
      },
      {
        id: 'schemaProposal:modify',
        title: 'Create and edit schema proposals',
        description: 'Lets the token manage schema proposals.',
      },
      {
        id: 'schemaProposal:describe',
        title: 'View schema proposals',
        description: 'Lets the token view schema proposals and add comments.',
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
        description: 'Lets the token report usage data.',
      },
      {
        id: 'traces:report',
        title: 'Report OTEL traces',
        description: 'Lets the token report traces.',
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
        description: 'Lets the token use the "hive dev" command for local composition.',
      },
      {
        id: 'schemaCheck:create',
        title: 'Check schema, service or subgraph',
        description: 'Lets the token run schema checks.',
      },
      {
        id: 'schemaVersion:publish',
        title: 'Publish schema, service or subgraph',
        description: 'Lets the token publish schemas.',
      },
      {
        id: 'schema:push',
        title: 'Push schema, service or subgraph',
        description: 'Lets the token push schema revisions to publish later.',
      },
      {
        id: 'schemaVersion:promote',
        title: 'Promote a schema version',
        description: 'Lets the token promote a schema version within the same project.',
      },
      {
        id: 'schemaVersion:deleteService',
        title: 'Delete service',
        description: 'Lets the token delete a service from the schema registry.',
      },
      {
        id: 'schemaCheck:approve',
        title: 'Approve schema check',
        description: 'Lets the token approve failed schema checks.',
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
        description: 'Lets the token create app deployments.',
      },
      {
        id: 'appDeployment:publish',
        title: 'Publish app deployment',
        description: 'Lets the token publish app deployments.',
      },
      {
        id: 'appDeployment:retire',
        title: 'Retire app deployment',
        description: 'Lets the token retire app deployments.',
      },
    ],
  },
];

/** The groups that apply to the whole organization. A project's token isn't offered them. */
export const organizationLevelGroups = [
  'organization',
  'members',
  'access-tokens',
  'scim',
  'audit-log',
];

/** Hive's expiry periods, as `TokenExpirationPeriod` has them. */
export const tokenExpiryOptions = [
  { value: 'never', label: 'Never' },
  { value: 'one-week', label: '1 week' },
  { value: 'two-weeks', label: '2 weeks' },
  { value: 'one-month', label: '1 month' },
  { value: 'six-months', label: '6 months' },
  { value: 'one-year', label: '1 year' },
];

/** What the viewer's own role lacks, so a personal token can't have it either. */
export const lockedForPersonal = ['member:modify'];
