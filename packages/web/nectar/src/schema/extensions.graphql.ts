/**
 * What the redesign draws and the API does not have yet, one block per feature in `features.ts`.
 * A block is a proposal for the backend: when the API ships a feature, its block is deleted here
 * and nectar's answers move onto the API's own fields.
 */
export const extensions = /* GraphQL */ `
  """
  The field is not in the API yet. Nectar refuses it when the feature is off.
  """
  directive @inFlight(feature: String!) on FIELD_DEFINITION

  # activity

  extend type Organization {
    """
    What happened in the organization, newest first: schema publishes, checks and proposals,
    metric alerts, and changes to its members, projects and plan. Only what the viewer may see.
    """
    activity(first: Int, after: String, filter: ActivityFilterInput): ActivityEntryConnection!
      @inFlight(feature: "activity")
    """
    What is wrong right now and still needs someone, most urgent first.
    """
    attention: [AttentionItem!]! @inFlight(feature: "activity")
    """
    How many activity entries are newer than the last time the viewer marked them seen.
    """
    viewerUnseenActivityCount: Int! @inFlight(feature: "activity")
  }

  extend type Mutation {
    markActivitySeen(input: MarkActivitySeenInput!): MarkActivitySeenResult!
      @inFlight(feature: "activity")
  }

  enum ActivityKind {
    SCHEMA
    ALERTS
    ORGANIZATION
  }

  enum ActivityType {
    SCHEMA_PUBLISHED
    SCHEMA_COMPOSITION_FAILED
    SCHEMA_CHECK_FAILED
    SCHEMA_CHECK_APPROVED
    PROPOSAL_OPENED
    PROPOSAL_APPROVED
    PROPOSAL_IMPLEMENTED
    PROPOSAL_CLOSED
    ALERT_FIRING
    ALERT_RECOVERED
    MEMBER_INVITED
    MEMBER_JOINED
    MEMBER_REMOVED
    PROJECT_CREATED
    PROJECT_DELETED
    TARGET_CREATED
    TARGET_DELETED
    PLAN_CHANGED
  }

  input ActivityFilterInput {
    kinds: [ActivityKind!]
    """
    Only what went wrong and has not been put right since.
    """
    needsAttention: Boolean
  }

  type ActivityEntryConnection {
    edges: [ActivityEntryEdge!]!
    pageInfo: PageInfo!
  }

  type ActivityEntryEdge {
    cursor: String!
    node: ActivityEntry!
  }

  type ActivityActor {
    """
    A person's display name, or the name a token or bot goes by.
    """
    name: String!
    user: User
  }

  type ActivityEntry {
    id: ID!
    type: ActivityType!
    kind: ActivityKind!
    """
    When it happened. For several publishes told as one, the latest.
    """
    at: DateTime!
    actors: [ActivityActor!]!
    project: Project
    target: Target
    """
    What it is about: a service, a proposal's title, an alert rule's name, a member's name or
    address, a plan.
    """
    subject: String
    """
    How many: publishes told as one, or the breaking changes a check found.
    """
    count: Int!
    needsAttention: Boolean!
    seen: Boolean!
  }

  enum AttentionType {
    ALERT_FIRING
    SCHEMA_CHECK_FAILING
    SCHEMA_NOT_COMPOSING
    CHANNEL_FAILING
    USAGE_LIMIT_EXCEEDED
    USAGE_LIMIT_NEAR
    ACCESS_TOKEN_EXPIRING
    MEMBERS_AWAITING_CONFIRMATION
  }

  enum AttentionSeverity {
    DANGER
    WARNING
    INFO
  }

  type AttentionItem {
    id: ID!
    type: AttentionType!
    severity: AttentionSeverity!
    """
    Since when it has been so. For a token, when it expires.
    """
    at: DateTime!
    project: Project
    target: Target
    """
    What it is about: an alert rule's name, a service, a channel's name, a token's title.
    """
    subject: String
    count: Int!
  }

  input MarkActivitySeenInput {
    organization: OrganizationReferenceInput!
  }

  type MarkActivitySeenResult {
    ok: MarkActivitySeenResultOk
    error: MarkActivitySeenResultError
  }

  type MarkActivitySeenResultOk {
    organization: Organization!
  }

  type MarkActivitySeenResultError implements Error {
    message: String!
  }

  # auditLog

  extend type Organization {
    """
    Every recorded change, newest first, for as long as the API keeps it (a year). Needs the
    permission the export needs.
    """
    auditLog(first: Int, after: String, filter: AuditLogListFilterInput): AuditLogEventConnection!
      @inFlight(feature: "auditLog")
  }

  input AuditLogListFilterInput {
    startDate: DateTime
    endDate: DateTime
    eventTypes: [String!]
  }

  type AuditLogEventConnection {
    edges: [AuditLogEventEdge!]!
    pageInfo: PageInfo!
  }

  type AuditLogEventEdge {
    cursor: String!
    node: AuditLogEvent!
  }

  type AuditLogEvent {
    id: ID!
    """
    One of the API's audit event types, such as ROLE_DELETED.
    """
    eventType: String!
    eventTime: DateTime!
    """
    Who did it. Null for what the identity provider or an access token did.
    """
    user: User
    userEmail: String
    ipAddress: String
    userAgent: String
    project: Project
    target: Target
    """
    What the API stores with the event, which differs by type.
    """
    metadata: JSONObject!
  }
`;
