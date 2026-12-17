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
    """
    Only what happened in one project, or in one target.
    """
    projectId: ID
    targetId: ID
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

  # pins

  extend type Organization {
    """
    What the viewer pinned in this organization. A pin to a project the viewer can no longer see
    is left out.
    """
    viewerPins: ViewerPins! @inFlight(feature: "pins")
  }

  extend type Mutation {
    createPin(input: CreatePinInput!): ViewerPinsResult! @inFlight(feature: "pins")
    deletePin(input: DeletePinInput!): ViewerPinsResult! @inFlight(feature: "pins")
    movePin(input: MovePinInput!): ViewerPinsResult! @inFlight(feature: "pins")
    createPinGroup(input: CreatePinGroupInput!): ViewerPinsResult! @inFlight(feature: "pins")
    updatePinGroup(input: UpdatePinGroupInput!): ViewerPinsResult! @inFlight(feature: "pins")
    """
    Deletes the group and the pins in it.
    """
    deletePinGroup(input: DeletePinGroupInput!): ViewerPinsResult! @inFlight(feature: "pins")
    movePinGroup(input: MovePinGroupInput!): ViewerPinsResult! @inFlight(feature: "pins")
  }

  enum PinType {
    PROJECT
    TARGET
    GRAPH
    PAGE
    ALERT_RULE
    SAVED_FILTER
    SCHEMA_CHECK
  }

  type ViewerPins {
    ungrouped: [Pin!]!
    groups: [PinGroup!]!
  }

  type PinGroup {
    id: ID!
    name: String!
    pins: [Pin!]!
  }

  type Pin {
    id: ID!
    type: PinType!
    """
    The path in the app, from the organization's slug on. The API does not read it.
    """
    url: String!
    label: String!
    project: Project
    target: Target
  }

  input CreatePinInput {
    organization: OrganizationReferenceInput!
    type: PinType!
    url: String!
    label: String!
    """
    The place the page belongs to, so the pin goes when the viewer can no longer see the place.
    """
    projectId: ID
    targetId: ID
    """
    Left out, the pin is not in a group.
    """
    groupId: ID
  }

  input DeletePinInput {
    organization: OrganizationReferenceInput!
    pinId: ID!
  }

  input MovePinInput {
    organization: OrganizationReferenceInput!
    pinId: ID!
    """
    Left out, the pin leaves its group.
    """
    groupId: ID
    """
    Where in the list, from 0. Left out, last.
    """
    index: Int
  }

  input CreatePinGroupInput {
    organization: OrganizationReferenceInput!
    name: String!
    """
    A pin to move into the new group.
    """
    pinId: ID
  }

  input UpdatePinGroupInput {
    organization: OrganizationReferenceInput!
    groupId: ID!
    name: String!
  }

  input DeletePinGroupInput {
    organization: OrganizationReferenceInput!
    groupId: ID!
  }

  input MovePinGroupInput {
    organization: OrganizationReferenceInput!
    groupId: ID!
    index: Int!
  }

  type ViewerPinsResult {
    ok: ViewerPinsResultOk
    error: ViewerPinsResultError
  }

  type ViewerPinsResultOk {
    pins: ViewerPins!
    """
    The pin or the group the mutation made.
    """
    pin: Pin
    group: PinGroup
  }

  type ViewerPinsResultError implements Error {
    message: String!
  }

  # dashboard

  extend type Organization {
    """
    The viewer's layout of the organization's dashboard, or the default while they have not
    changed it.
    """
    viewerDashboard: Dashboard! @inFlight(feature: "dashboard")
    """
    Usage across every project of the organization the viewer can see, within its retention.
    """
    usageSummary(period: DateRangeInput!): OrganizationUsageSummary! @inFlight(feature: "dashboard")
  }

  extend type Mutation {
    """
    Replaces the viewer's layout. The Needs attention block has to stay, once.
    """
    updateViewerDashboard(input: UpdateViewerDashboardInput!): ViewerDashboardResult!
      @inFlight(feature: "dashboard")
    """
    Goes back to the default layout.
    """
    resetViewerDashboard(input: ResetViewerDashboardInput!): ViewerDashboardResult!
      @inFlight(feature: "dashboard")
  }

  enum DashboardBlockSize {
    """
    A quarter of the row.
    """
    S
    M
    L
    FULL
  }

  enum DashboardBlockStyle {
    OPEN
    PANEL
    TRAY
  }

  type Dashboard {
    isDefault: Boolean!
    """
    In reading order. Rows fill from the sizes.
    """
    blocks: [DashboardBlock!]!
  }

  type DashboardBlock {
    id: ID!
    """
    The block's name in the app's catalogue. The API does not know the catalogue.
    """
    kind: String!
    size: DashboardBlockSize!
    style: DashboardBlockStyle!
    """
    The one place a block reads. Null for a block about the whole organization.
    """
    project: Project
    target: Target
    """
    The filters and date range the block brought from the page it was added on.
    """
    settings: JSONObject
  }

  input DashboardBlockInput {
    """
    Left out for a block that is new.
    """
    id: ID
    kind: String!
    size: DashboardBlockSize!
    style: DashboardBlockStyle!
    projectId: ID
    targetId: ID
    settings: JSONObject
  }

  input UpdateViewerDashboardInput {
    organization: OrganizationReferenceInput!
    blocks: [DashboardBlockInput!]!
  }

  input ResetViewerDashboardInput {
    organization: OrganizationReferenceInput!
  }

  type ViewerDashboardResult {
    ok: ViewerDashboardResultOk
    error: ViewerDashboardResultError
  }

  type ViewerDashboardResultOk {
    dashboard: Dashboard!
  }

  type ViewerDashboardResultError implements Error {
    message: String!
  }

  type OrganizationUsageSummary {
    totalRequests: SafeInt!
    totalFailures: SafeInt!
    """
    Distinct operations, by hash, counted once per target they are sent to.
    """
    totalOperations: Int!
    duration: DurationValues!
  }

  # organizationChannels

  extend type Organization {
    """
    The organization's notification channels that reach a project the viewer can see. Needs the
    permission to change alerts in at least one project.
    """
    notificationChannels: [NotificationChannel!]! @inFlight(feature: "organizationChannels")
    notificationChannel(id: ID!): NotificationChannel @inFlight(feature: "organizationChannels")
    viewerCanCreateNotificationChannels: Boolean! @inFlight(feature: "organizationChannels")
  }

  extend type Mutation {
    createNotificationChannel(input: CreateNotificationChannelInput!): NotificationChannelResult!
      @inFlight(feature: "organizationChannels")
    """
    Changes which projects may use a channel. A project that loses it stops sending to it.
    """
    updateNotificationChannelProjects(
      input: UpdateNotificationChannelProjectsInput!
    ): NotificationChannelResult! @inFlight(feature: "organizationChannels")
    deleteNotificationChannel(
      input: DeleteNotificationChannelInput!
    ): DeleteNotificationChannelResult! @inFlight(feature: "organizationChannels")
  }

  type NotificationChannel {
    id: ID!
    """
    The channel as the API has it today: its name, where it posts, whether it is on, and its
    deliveries.
    """
    channel: AlertChannel!
    """
    Where it posts, without what could be a secret: a Slack channel's name, or a URL's host.
    """
    sendsTo: String!
    """
    Every project may use it, the ones made later too.
    """
    allProjects: Boolean!
    """
    The projects that may use it, of those the viewer can see.
    """
    projects: [Project!]!
    """
    How many more projects use it that the viewer cannot see. Zero when allProjects.
    """
    hiddenProjectsCount: Int!
    metricAlertRulesCount: Int!
    schemaNotificationsCount: Int!
    viewerCanModify: Boolean!
  }

  input CreateNotificationChannelInput {
    organization: OrganizationReferenceInput!
    name: String!
    type: AlertChannelType!
    slack: SlackChannelInput
    webhook: WebhookChannelInput
    """
    Left out, every project may use it.
    """
    projectIds: [ID!]
  }

  input UpdateNotificationChannelProjectsInput {
    channelId: ID!
    """
    Left out, every project may use it.
    """
    projectIds: [ID!]
  }

  input DeleteNotificationChannelInput {
    channelId: ID!
  }

  type NotificationChannelResult {
    ok: NotificationChannelResultOk
    error: NotificationChannelResultError
  }

  type NotificationChannelResultOk {
    notificationChannel: NotificationChannel!
  }

  type NotificationChannelResultError implements Error {
    message: String!
    inputErrors: AddAlertChannelInputErrors
  }

  type DeleteNotificationChannelResult {
    ok: DeleteNotificationChannelResultOk
    error: NotificationChannelResultError
  }

  type DeleteNotificationChannelResultOk {
    deletedNotificationChannelId: ID!
  }

  # ownershipTransfer

  extend type Organization {
    """
    The owner's standing request that a member take the organization over. Null for everyone but
    the owner, and once it was answered or ran out.
    """
    pendingOwnershipTransfer: PendingOwnershipTransfer @inFlight(feature: "ownershipTransfer")
  }

  extend type Mutation {
    cancelOrganizationTransfer(
      input: CancelOrganizationTransferInput!
    ): CancelOrganizationTransferResult! @inFlight(feature: "ownershipTransfer")
  }

  type PendingOwnershipTransfer {
    recipient: Member!
    requestedAt: DateTime!
    expiresAt: DateTime!
  }

  input CancelOrganizationTransferInput {
    organization: OrganizationReferenceInput!
  }

  type CancelOrganizationTransferResult {
    ok: CancelOrganizationTransferResultOk
    error: CancelOrganizationTransferResultError
  }

  type CancelOrganizationTransferResultOk {
    organization: Organization!
  }

  type CancelOrganizationTransferResultError implements Error {
    message: String!
  }

  # latencyDistribution

  extend type OperationsStats {
    """
    The requests of the period by response time, in bands that widen as they go up.
    """
    durationHistogram: [LatencyBand!]! @inFlight(feature: "latencyDistribution")
    """
    The same bands over time, for a heatmap.
    """
    durationHeatmap(resolution: Int!): LatencyHeatmap! @inFlight(feature: "latencyDistribution")
  }

  type LatencyBand {
    """
    In milliseconds, from and up to but not including.
    """
    from: Float!
    """
    Null for the last band, which has no upper end.
    """
    to: Float
    count: SafeInt!
  }

  type LatencyHeatmap {
    """
    Where each band starts, in milliseconds, lowest first.
    """
    bands: [Float!]!
    columns: [LatencyHeatmapColumn!]!
  }

  type LatencyHeatmapColumn {
    date: DateTime!
    """
    The requests in each band, in the order of bands.
    """
    counts: [SafeInt!]!
  }

  # supportTicketAuthors

  extend type SupportTicket {
    """
    The member who opened it. Null when they are no longer one.
    """
    requester: User @inFlight(feature: "supportTicketAuthors")
  }

  extend type SupportTicketComment {
    """
    The member who wrote it. Null for a message from support.
    """
    author: User @inFlight(feature: "supportTicketAuthors")
  }

  # contractEditing

  extend type Mutation {
    """
    Changes a contract's tags. Its name stays, since gateways fetch the contract by it. The change
    takes effect with the next version of the schema.
    """
    updateContract(input: UpdateContractInput!): UpdateContractResult!
      @inFlight(feature: "contractEditing")
  }

  input UpdateContractInput {
    contractId: ID!
    includeTags: [String!]
    excludeTags: [String!]
    removeUnreachableTypesFromPublicApiSchema: Boolean!
  }

  type UpdateContractResult {
    ok: UpdateContractResultOk
    error: UpdateContractResultError
  }

  type UpdateContractResultOk {
    updatedContract: Contract!
  }

  type UpdateContractResultError implements Error {
    message: String!
    details: CreateContractInputErrors
  }

  # listTotals

  extend type MemberConnection {
    """
    How many match, on every page together.
    """
    total: Int! @inFlight(feature: "listTotals")
  }

  extend type GroupConnection {
    total: Int! @inFlight(feature: "listTotals")
  }

  extend type OrganizationInvitationConnection {
    total: Int! @inFlight(feature: "listTotals")
  }

  extend type SupportTicketConnection {
    total: Int! @inFlight(feature: "listTotals")
  }

  extend type SchemaProposalConnection {
    total: Int! @inFlight(feature: "listTotals")
  }

  # targetCreatedAt

  extend type Target {
    createdAt: DateTime! @inFlight(feature: "targetCreatedAt")
  }

  # projectCheckSummary

  extend type Project {
    """
    The schema checks that ran in the period, on every target of the project.
    """
    schemaChecksSummary(period: DateRangeInput!): SchemaChecksSummary!
      @inFlight(feature: "projectCheckSummary")
  }

  type SchemaChecksSummary {
    total: Int!
    successful: Int!
    failed: Int!
    """
    Failed, and waiting for someone to approve their breaking changes.
    """
    awaitingApproval: Int!
  }

  # viewerPreferences

  extend type Query {
    viewerPreferences: ViewerPreferences! @inFlight(feature: "viewerPreferences")
  }

  extend type Mutation {
    updateViewerPreferences(input: UpdateViewerPreferencesInput!): ViewerPreferencesResult!
      @inFlight(feature: "viewerPreferences")
    """
    Hides a banner for one target, or Getting started for one organization, for the viewer only.
    """
    hideItem(input: HideItemInput!): ViewerPreferencesResult!
      @inFlight(feature: "viewerPreferences")
    showHiddenItem(input: ShowHiddenItemInput!): ViewerPreferencesResult!
      @inFlight(feature: "viewerPreferences")
  }

  type ViewerPreferences {
    """
    The bell shows its dot only for what needs attention, not for every new entry.
    """
    bellOnlyForAttention: Boolean!
    """
    The kinds of activity the viewer sees, in every organization. What needs attention is shown
    whatever its kind.
    """
    activityKinds: [ActivityKind!]!
    hiddenItems: [HiddenItem!]!
  }

  enum HiddenItemType {
    GETTING_STARTED
    BANNER
  }

  type HiddenItem {
    id: ID!
    type: HiddenItemType!
    """
    Which banner, by the name the app gives it. Null for Getting started.
    """
    banner: String
    organization: Organization!
    target: Target
    hiddenAt: DateTime!
  }

  input UpdateViewerPreferencesInput {
    bellOnlyForAttention: Boolean
    activityKinds: [ActivityKind!]
  }

  input HideItemInput {
    type: HiddenItemType!
    banner: String
    organizationId: ID!
    targetId: ID
  }

  input ShowHiddenItemInput {
    id: ID!
  }

  type ViewerPreferencesResult {
    ok: ViewerPreferencesResultOk
    error: ViewerPreferencesResultError
  }

  type ViewerPreferencesResultOk {
    preferences: ViewerPreferences!
  }

  type ViewerPreferencesResultError implements Error {
    message: String!
  }

  # invitationDetails

  extend type OrganizationInvitationPayload {
    """
    The address the invitation was sent to, which is the viewer's.
    """
    email: String! @inFlight(feature: "invitationDetails")
    role: MemberRole! @inFlight(feature: "invitationDetails")
    expiresAt: DateTime! @inFlight(feature: "invitationDetails")
  }

  enum OrganizationInvitationErrorCode {
    NOT_FOUND
    EXPIRED
    WRONG_ACCOUNT
    ALREADY_MEMBER
    SSO_REQUIRED
    PROVISIONED_ACCOUNT
  }

  extend type OrganizationInvitationError {
    code: OrganizationInvitationErrorCode! @inFlight(feature: "invitationDetails")
    """
    The organization, for every code but NOT_FOUND and WRONG_ACCOUNT.
    """
    organizationName: String @inFlight(feature: "invitationDetails")
    """
    When it ran out, for EXPIRED.
    """
    expiredAt: DateTime @inFlight(feature: "invitationDetails")
  }

  # retirementVerdict

  extend type AppDeployment {
    """
    Whether the target's protection settings would let it be retired now. Null for a deployment
    that is not active.
    """
    retirement: AppDeploymentRetirement @inFlight(feature: "retirementVerdict")
  }

  type AppDeploymentRetirement {
    allowed: Boolean!
    """
    Why not, in the words the retire mutation refuses with.
    """
    blockedBy: String
    daysSinceCreation: Int!
    requiredMinDaysSinceCreation: Int
    daysSinceLastUsed: Int
    requiredMinDaysInactive: Int
    currentTrafficPercentage: Float
    maxTrafficPercentage: Float
  }
`;
