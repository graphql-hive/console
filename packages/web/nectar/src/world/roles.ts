import type { Role } from './types';

/**
 * Every permission a member role can hold, in the API's order
 * (`packages/services/api/src/modules/organization/lib/organization-member-permissions.ts`).
 */
export const permissions = [
  'organization:describe',
  'support:manageTickets',
  'accessToken:modify',
  'organization:modifySlug',
  'auditLog:export',
  'organization:delete',
  'member:describe',
  'member:modify',
  'billing:describe',
  'billing:update',
  'oidc:modify',
  'gitHubIntegration:modify',
  'slackIntegration:modify',
  'project:create',
  'project:describe',
  'project:delete',
  'project:modifySettings',
  'projectAccessToken:modify',
  'sharedSavedFilter:modify',
  'schemaLinting:modifyOrganizationRules',
  'schemaLinting:modifyProjectRules',
  'target:create',
  'target:delete',
  'target:modifySettings',
  'alert:modify',
  'targetAccessToken:modify',
  'cdnAccessToken:modify',
  'laboratory:describe',
  'laboratory:modify',
  'laboratory:modifyPreflightScript',
  'schemaCheck:approve',
  'schemaProposal:describe',
  'schemaProposal:modify',
  'personalAccessToken:modify',
  'schema:compose',
  'schemaCheck:create',
  'schemaVersion:publish',
  'schema:push',
  'schemaVersion:deleteService',
  'schemaVersion:promote',
  'appDeployment:create',
  'appDeployment:publish',
  'appDeployment:retire',
  'usage:report',
  'traces:report',
] as const;

export type Permission = (typeof permissions)[number];

const role = (
  name: string,
  description: string,
  held: readonly Permission[],
  locked?: boolean,
): Role => ({ name, description, permissions: held, locked });

/** The two roles every organization starts with, holding what the API gives them. */
export const admin = role('Admin', 'Full access to all organization resources', permissions, true);

export const viewer = role(
  'Viewer',
  'Read-only access to all organization resources',
  ['organization:describe', 'support:manageTickets', 'project:describe', 'laboratory:describe'],
  true,
);

export const schemaReviewer = role(
  'Schema reviewer',
  'Approves failed schema checks on the projects it is given',
  [
    'organization:describe',
    'project:describe',
    'laboratory:describe',
    'schemaCheck:approve',
    'schemaProposal:describe',
    'schemaProposal:modify',
    'personalAccessToken:modify',
  ],
);

export const releaseManager = role('Release manager', 'Publishes schemas and app deployments', [
  'organization:describe',
  'project:describe',
  'schemaCheck:create',
  'schemaVersion:publish',
  'schemaVersion:promote',
  'appDeployment:create',
  'appDeployment:publish',
  'appDeployment:retire',
]);

export const billing = role('Billing', 'Sees usage and invoices, and can change the plan', [
  'organization:describe',
  'billing:describe',
  'billing:update',
]);
