import { z } from 'zod';
import { ResourceAssignmentModel } from '../../organization/lib/resource-assignment-model';

/** Set when a legacy target access token caused the event, as such a token has no actor. */
const TargetAccessTokenModel = z.object({ token: z.string() }).nullable();

export const AuditLogModel = z.union([
  z.object({
    eventType: z.literal('USER_INVITED'),
    metadata: z.object({
      inviteeEmail: z.string(),
      roleId: z.uuid(),
    }),
  }),
  z.object({
    eventType: z.literal('USER_JOINED'),
    metadata: z.object({
      inviteeEmail: z.string(),
    }),
  }),
  z.object({
    eventType: z.literal('USER_REMOVED'),
    metadata: z.object({
      removedUserId: z.uuid(),
      removedUserEmail: z.string(),
    }),
  }),
  z.object({
    eventType: z.literal('USER_SIGNED_IN'),
    metadata: z.object({
      method: z.enum(['emailpassword', 'github', 'google', 'okta', 'oidc']),
      email: z.string(),
      /**
       * Whether the email address is proven (verified by us or the identity provider).
       * If `false`, the event has no actor, as it can not be attributed to the owner of the email.
       * `null` for OIDC sign ins, where the organization's own identity provider asserts the identity.
       */
      emailVerified: z.boolean().nullable(),
      oidcIntegrationId: z.string().nullable(),
      /**
       * Whether the user was created as part of this sign in (sign up).
       */
      newUser: z.boolean(),
    }),
  }),
  z.object({
    eventType: z.literal('USER_SIGN_IN_FAILED'),
    metadata: z.object({
      method: z.enum(['emailpassword', 'github', 'google', 'okta', 'oidc']),
      reason: z.enum([
        'UNKNOWN_USER',
        'INVALID_CREDENTIALS',
        'SSO_REQUIRED',
        'USER_NOT_PROVISIONED',
        'USER_DEACTIVATED',
        'IDENTITY_PROVIDER_ERROR',
        'NOT_ALLOWED',
        'ACCOUNT_LINK_CONFIRMATION_REQUIRED',
      ]),
      email: z.string().nullable(),
      oidcIntegrationId: z.string().nullable(),
    }),
  }),
  z.object({
    eventType: z.literal('USER_SETTINGS_UPDATED'),
    metadata: z.object({
      updatedFields: z.string(),
    }),
  }),
  z.object({
    eventType: z.literal('SCIM_USER_CREATED'),
    metadata: z.object({
      userId: z.uuid(),
      externalId: z.string(),
    }),
  }),
  z.object({
    eventType: z.literal('SCIM_USER_UPDATED'),
    metadata: z.object({
      userId: z.uuid(),
      updatedFields: z.string(),
    }),
  }),
  z.object({
    eventType: z.literal('SCIM_GROUP_CREATED'),
    metadata: z.object({
      groupId: z.uuid(),
      externalId: z.string().nullable(),
    }),
  }),
  z.object({
    eventType: z.literal('SCIM_GROUP_UPDATED'),
    metadata: z.object({
      groupId: z.uuid(),
      updatedFields: z.string(),
    }),
  }),
  z.object({
    eventType: z.literal('SCIM_GROUP_DELETED'),
    metadata: z.object({
      groupId: z.uuid(),
    }),
  }),
  z.object({
    eventType: z.literal('ORGANIZATION_POLICY_UPDATED'),
    metadata: z.object({
      allowOverrides: z.boolean(),
      policy: z.string(),
    }),
  }),
  z.object({
    eventType: z.literal('ORGANIZATION_PLAN_UPDATED'),
    metadata: z.object({
      previousPlan: z.string(),
      newPlan: z.string(),
    }),
  }),
  z.object({
    eventType: z.literal('ORGANIZATION_TRANSFERRED'),
    metadata: z.object({
      newOwnerId: z.uuid(),
      newOwnerEmail: z.string(),
    }),
  }),
  z.object({
    eventType: z.literal('ORGANIZATION_TRANSFERRED_REQUEST'),
    metadata: z.object({
      newOwnerId: z.uuid(),
      newOwnerEmail: z.string().nullable(),
    }),
  }),
  z.object({
    eventType: z.literal('PROJECT_CREATED'),
    metadata: z.object({
      projectId: z.uuid().nullish(),
      projectSlug: z.string(),
      projectType: z.string(),
    }),
  }),
  z.object({
    eventType: z.literal('PROJECT_POLICY_UPDATED'),
    metadata: z.object({
      projectId: z.uuid(),
      policy: z.string(),
    }),
  }),
  z.object({
    eventType: z.literal('PROJECT_SLUG_UPDATED'),
    metadata: z.object({
      previousSlug: z.string(),
      newSlug: z.string(),
    }),
  }),
  z.object({
    eventType: z.literal('PROJECT_DELETED'),
    metadata: z.object({
      projectId: z.uuid(),
      projectSlug: z.string(),
    }),
  }),
  z.object({
    eventType: z.literal('TARGET_CREATED'),
    metadata: z.object({
      projectId: z.uuid(),
      targetId: z.uuid(),
      targetSlug: z.string(),
    }),
  }),
  z.object({
    eventType: z.literal('TARGET_SLUG_UPDATED'),
    metadata: z.object({
      projectId: z.uuid(),
      targetId: z.uuid(),
      previousSlug: z.string(),
      newSlug: z.string(),
    }),
  }),
  z.object({
    eventType: z.literal('TARGET_GRAPHQL_ENDPOINT_URL_UPDATED'),
    metadata: z.object({
      projectId: z.uuid(),
      targetId: z.uuid(),
      graphqlEndpointUrl: z.string().nullish(),
    }),
  }),
  z.object({
    eventType: z.literal('TARGET_SCHEMA_CHECK_SELF_APPROVAL_UPDATED'),
    metadata: z.object({
      projectId: z.uuid(),
      targetId: z.uuid(),
      allowSchemaCheckSelfApproval: z.boolean(),
    }),
  }),
  z.object({
    eventType: z.literal('TARGET_SCHEMA_COMPOSITION_UPDATED'),
    metadata: z.object({
      projectId: z.uuid(),
      targetId: z.uuid(),
      nativeComposition: z.boolean(),
    }),
  }),
  z.object({
    eventType: z.literal('TARGET_CDN_ACCESS_TOKEN_CREATED'),
    metadata: z.object({
      projectId: z.uuid(),
      targetId: z.uuid(),
      alias: z.string(),
      token: z.string(),
    }),
  }),
  z.object({
    eventType: z.literal('TARGET_CDN_ACCESS_TOKEN_DELETED'),
    metadata: z.object({
      projectId: z.uuid(),
      targetId: z.uuid(),
      alias: z.string(),
    }),
  }),
  z.object({
    eventType: z.literal('TARGET_TOKEN_CREATED'),
    metadata: z.object({
      projectId: z.uuid(),
      targetId: z.uuid(),
      alias: z.string(),
      token: z.string(),
    }),
  }),
  z.object({
    eventType: z.literal('TARGET_TOKEN_DELETED'),
    metadata: z.object({
      projectId: z.uuid(),
      targetId: z.uuid(),
      alias: z.string(),
    }),
  }),
  z.object({
    eventType: z.literal('TARGET_DELETED'),
    metadata: z.object({
      projectId: z.uuid(),
      targetId: z.uuid(),
      targetSlug: z.string(),
    }),
  }),
  z.object({
    eventType: z.literal('ROLE_CREATED'),
    metadata: z.object({
      roleId: z.uuid(),
      roleName: z.string(),
    }),
  }),
  z.object({
    eventType: z.literal('ROLE_ASSIGNED'),
    metadata: z.object({
      roleId: z.uuid(),
      updatedMember: z.string(),
      previousMemberRole: z.string().nullable(),
      userIdAssigned: z.string(),
    }),
  }),
  z.object({
    eventType: z.literal('ROLE_DELETED'),
    metadata: z.object({
      roleId: z.uuid(),
      roleName: z.string(),
    }),
  }),
  z.object({
    eventType: z.literal('ROLE_UPDATED'),
    metadata: z.object({
      roleId: z.uuid(),
      roleName: z.string(),
      updatedFields: z.string(),
    }),
  }),
  z.object({
    eventType: z.literal('SUPPORT_TICKET_CREATED'),
    metadata: z.object({
      ticketId: z.string(),
      ticketSubject: z.string(),
      ticketDescription: z.string(),
      ticketPriority: z.string(),
    }),
  }),
  z.object({
    eventType: z.literal('SUPPORT_TICKET_UPDATED'),
    metadata: z.object({
      ticketId: z.string(),
      updatedFields: z.string(),
    }),
  }),
  z.object({
    eventType: z.literal('COLLECTION_CREATED'),
    metadata: z.object({
      collectionId: z.uuid(),
      collectionName: z.string(),
      targetId: z.string(),
    }),
  }),
  z.object({
    eventType: z.literal('COLLECTION_UPDATED'),
    metadata: z.object({
      collectionId: z.uuid(),
      collectionName: z.string(),
      updatedFields: z.string(),
    }),
  }),
  z.object({
    eventType: z.literal('COLLECTION_DELETED'),
    metadata: z.object({
      collectionId: z.uuid(),
      collectionName: z.string(),
    }),
  }),
  z.object({
    eventType: z.literal('OPERATION_IN_DOCUMENT_COLLECTION_CREATED'),
    metadata: z.object({
      collectionId: z.uuid(),
      collectionName: z.string(),
      targetId: z.uuid(),
      operationId: z.uuid(),
      operationQuery: z.string(),
    }),
  }),
  z.object({
    eventType: z.literal('OPERATION_IN_DOCUMENT_COLLECTION_UPDATED'),
    metadata: z.object({
      collectionId: z.uuid(),
      collectionName: z.string(),
      operationId: z.uuid(),
      updatedFields: z.string(),
    }),
  }),
  z.object({
    eventType: z.literal('OPERATION_IN_DOCUMENT_COLLECTION_DELETED'),
    metadata: z.object({
      collectionId: z.uuid(),
      collectionName: z.string(),
      operationId: z.uuid(),
    }),
  }),
  z.object({
    eventType: z.literal('ORGANIZATION_CREATED'),
    metadata: z.object({
      organizationSlug: z.string(),
    }),
  }),
  z.object({
    eventType: z.literal('ORGANIZATION_SLUG_UPDATED'),
    metadata: z.object({
      previousSlug: z.string(),
      newSlug: z.string(),
    }),
  }),
  z.object({
    eventType: z.literal('ORGANIZATION_DELETED'),
  }),
  z.object({
    eventType: z.literal('ORGANIZATION_UPDATED_INTEGRATION'),
    metadata: z.object({
      integrationId: z.string().nullable(),
      integrationType: z.enum(['SLACK', 'GITHUB']),
      integrationStatus: z.enum(['ENABLED', 'DISABLED']),
    }),
  }),
  z.object({
    eventType: z.literal('SUBSCRIPTION_CREATED'),
    metadata: z.object({
      paymentMethodId: z.string().nullish(),
      operations: z.number(),
      previousPlan: z.string(),
      newPlan: z.string(),
    }),
  }),
  z.object({
    eventType: z.literal('SUBSCRIPTION_UPDATED'),
    metadata: z.object({
      updatedFields: z.string(),
    }),
  }),
  z.object({
    eventType: z.literal('SUBSCRIPTION_CANCELED'),
    metadata: z.object({
      previousPlan: z.string(),
      newPlan: z.string(),
    }),
  }),
  z.object({
    eventType: z.literal('OIDC_INTEGRATION_CREATED'),
    metadata: z.object({
      integrationId: z.uuid(),
    }),
  }),
  z.object({
    eventType: z.literal('OIDC_INTEGRATION_DELETED'),
    metadata: z.object({
      integrationId: z.uuid(),
    }),
  }),
  z.object({
    eventType: z.literal('OIDC_INTEGRATION_UPDATED'),
    metadata: z.object({
      integrationId: z.uuid(),
      updatedFields: z.string(),
    }),
  }),
  z.object({
    eventType: z.literal('PREFLIGHT_SCRIPT_CHANGED'),
    metadata: z.object({
      scriptContents: z.string(),
    }),
  }),
  z.object({
    eventType: z.literal('ORGANIZATION_ACCESS_TOKEN_CREATED'),
    metadata: z.object({
      organizationAccessTokenId: z.uuid(),
      permissions: z.array(z.string()).nullable(),
      assignedResources: ResourceAssignmentModel,
      userId: z
        .string()
        // optional, because it was introduced later on.
        .optional()
        .nullable()
        .transform(value => value ?? null),
      projectId: z
        .string()
        // optional, because it was introduced later on.
        .optional()
        .nullable()
        .transform(value => value ?? null),
    }),
  }),
  z.object({
    eventType: z.literal('ORGANIZATION_ACCESS_TOKEN_DELETED'),
    metadata: z.object({
      organizationAccessTokenId: z.uuid(),
    }),
  }),
  z.object({
    eventType: z.literal('SAVED_FILTER_CREATED'),
    metadata: z.object({
      filterId: z.uuid(),
      filterName: z.string(),
      visibility: z.string(),
      projectId: z.uuid(),
    }),
  }),
  z.object({
    eventType: z.literal('SAVED_FILTER_UPDATED'),
    metadata: z.object({
      filterId: z.uuid(),
      filterName: z.string(),
      updatedFields: z.string(),
    }),
  }),
  z.object({
    eventType: z.literal('SAVED_FILTER_DELETED'),
    metadata: z.object({
      filterId: z.uuid(),
      filterName: z.string(),
    }),
  }),
  z.object({
    eventType: z.literal('SCHEMA_PUBLISHED'),
    metadata: z.object({
      projectId: z.uuid(),
      targetId: z.uuid(),
      schemaVersionId: z.uuid(),
      serviceName: z.string().nullable(),
      targetAccessToken: TargetAccessTokenModel,
    }),
  }),
  z.object({
    eventType: z.literal('SCHEMA_DELETED'),
    metadata: z.object({
      projectId: z.uuid(),
      targetId: z.uuid(),
      schemaVersionId: z.uuid(),
      serviceName: z.string(),
      targetAccessToken: TargetAccessTokenModel,
    }),
  }),
  z.object({
    eventType: z.literal('SCHEMA_VERSION_PROMOTED'),
    metadata: z.object({
      projectId: z.uuid(),
      targetId: z.uuid(),
      schemaVersionId: z.uuid(),
      sourceTargetId: z.uuid(),
      sourceSchemaVersionId: z.uuid(),
    }),
  }),
  z.object({
    eventType: z.literal('SCHEMA_CHECK_APPROVED'),
    metadata: z.object({
      projectId: z.uuid(),
      targetId: z.uuid(),
      schemaCheckId: z.uuid(),
      serviceName: z.string().nullable(),
      targetAccessToken: TargetAccessTokenModel,
    }),
  }),
]);

export type AuditLogSchemaEvent = z.infer<typeof AuditLogModel>;

export type AuditLogEventType = AuditLogSchemaEvent['eventType'];

export const auditLogEventTypes: readonly AuditLogEventType[] = AuditLogModel.options.map(
  option => option.shape.eventType.value,
);

const AuditLogClickhouseObjectModel = z.object({
  id: z.string(),
  timestamp: z.string(),
  organizationId: z.string(),
  eventAction: z.enum(auditLogEventTypes as [string, ...string[]]),
  userId: z.string(),
  userEmail: z.string(),
  accessTokenId: z.string(),
  ipAddress: z.string(),
  userAgent: z.string(),
  metadata: z.string(),
});

export type AuditLogType = z.infer<typeof AuditLogClickhouseObjectModel>;

export const AuditLogClickhouseArrayModel = z.array(AuditLogClickhouseObjectModel);
