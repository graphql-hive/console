import { gql } from 'graphql-modules';

export default gql`
  extend type Query {
    me: User!
    """
    A pending request for linking a sign-in identity to the viewer's account.
    Only available to the account the identity would be linked to.
    """
    accountLinkRequest(input: AccountLinkRequestInput!): AccountLinkRequestResult!
  }

  extend type Mutation {
    updateMe(input: UpdateMeInput!): UpdateMeResult!
    sendVerificationEmail(input: SendVerificationEmailInput!): SendVerificationEmailResult!
    verifyEmail(input: VerifyEmailInput!): VerifyEmailResult!
    """
    Link the sign-in identity of a pending request to the viewer's account.
    """
    confirmAccountLink(input: AccountLinkRequestInput!): ConfirmAccountLinkResult!
    """
    Discard a pending request for linking a sign-in identity. Does not require a session.
    """
    rejectAccountLink(input: AccountLinkRequestInput!): RejectAccountLinkResult!
  }

  input AccountLinkRequestInput {
    requestId: ID!
    token: String!
  }

  type AccountLinkRequest {
    id: ID!
    email: String!
    """
    Human readable name of the sign-in method that would be linked.
    """
    methodLabel: String!
    """
    Slug of the organization that configured the identity provider, if the method is OIDC.
    """
    oidcOrganizationSlug: String
    createdAt: DateTime!
  }

  type AccountLinkRequestError implements Error {
    message: String!
  }

  """
  @oneOf
  """
  type AccountLinkRequestResult {
    ok: AccountLinkRequest
    error: AccountLinkRequestError
  }

  type ConfirmAccountLinkOk {
    user: User!
  }

  type ConfirmAccountLinkError implements Error {
    message: String!
  }

  """
  @oneOf
  """
  type ConfirmAccountLinkResult {
    ok: ConfirmAccountLinkOk
    error: ConfirmAccountLinkError
  }

  type RejectAccountLinkOk {
    rejected: Boolean!
  }

  type RejectAccountLinkError implements Error {
    message: String!
  }

  """
  @oneOf
  """
  type RejectAccountLinkResult {
    ok: RejectAccountLinkOk
    error: RejectAccountLinkError
  }

  input UpdateMeInput {
    fullName: String!
    displayName: String!
  }

  type UpdateMeOk {
    updatedUser: User!
  }

  type UpdateMeInputErrors {
    fullName: String
    displayName: String
  }

  type UpdateMeError implements Error {
    message: String!
    """
    The detailed validation error messages for the input fields.
    """
    inputErrors: UpdateMeInputErrors!
  }

  """
  @oneOf
  """
  type UpdateMeResult {
    ok: UpdateMeOk
    error: UpdateMeError
  }

  input SendVerificationEmailInput {
    userIdentityId: ID!
    resend: Boolean
  }

  type SendVerificationEmailOk {
    expiresAt: DateTime!
  }

  type SendVerificationEmailError implements Error {
    message: String!
    emailAlreadyVerified: Boolean!
  }

  """
  @oneOf
  """
  type SendVerificationEmailResult {
    ok: SendVerificationEmailOk
    error: SendVerificationEmailError
  }

  input VerifyEmailInput {
    userIdentityId: ID!
    email: String!
    token: String!
  }

  type VerifyEmailOk {
    verified: Boolean!
  }

  type VerifyEmailError implements Error {
    message: String!
  }

  """
  @oneOf
  """
  type VerifyEmailResult {
    ok: VerifyEmailOk
    error: VerifyEmailError
  }

  type User {
    id: ID! @tag(name: "public")
    email: String! @tag(name: "public")
    fullName: String!
    displayName: String! @tag(name: "public")
    provider: AuthProviderType! @tag(name: "public")
    providers: [AuthProviderType!]!
    isAdmin: Boolean!
    """
    The sign-in methods connected to the account, oldest first.
    Only available for the viewer's own account; null for any other user.
    """
    signInMethods: [UserSignInMethod!]
  }

  """
  A sign-in identity connected to an account. Each one gives full access to the account.
  """
  type UserSignInMethod {
    id: ID!
    type: UserSignInMethodType!
    """
    The email address the identity signs in with.
    """
    email: String!
    """
    For OIDC, the slug of the organization that configured the identity provider.
    """
    oidcOrganizationSlug: String
    """
    When the sign-in method was connected to the account.
    """
    addedAt: DateTime!
  }

  enum UserSignInMethodType {
    EMAIL_PASSWORD
    GITHUB
    GOOGLE
    OKTA
    OIDC
  }

  type UserConnection {
    nodes: [User!]!
    total: Int!
  }

  enum AuthProviderType {
    GOOGLE @tag(name: "public")
    GITHUB @tag(name: "public")
    """
    Username-Password-Authentication
    """
    USERNAME_PASSWORD @tag(name: "public")
    """
    OpenID Connect
    """
    OIDC @tag(name: "public")
  }

  enum OrganizationAccessScope {
    READ
    DELETE
    SETTINGS
    INTEGRATIONS
    MEMBERS
  }

  enum ProjectAccessScope {
    READ
    DELETE
    SETTINGS
    ALERTS
    OPERATIONS_STORE_READ
    OPERATIONS_STORE_WRITE
  }

  enum TargetAccessScope {
    READ
    DELETE
    SETTINGS
    REGISTRY_READ
    REGISTRY_WRITE
    TOKENS_READ
    TOKENS_WRITE
  }

  enum PermissionLevelType {
    ORGANIZATION @tag(name: "public")
    PROJECT @tag(name: "public")
    TARGET @tag(name: "public")
    SERVICE @tag(name: "public")
    APP_DEPLOYMENT @tag(name: "public")
  }

  type Permission {
    id: ID! @tag(name: "public")
    title: String! @tag(name: "public")
    description: String! @tag(name: "public")
    level: PermissionLevelType! @tag(name: "public")
    dependsOnId: ID @tag(name: "public")
    isReadOnly: Boolean!
    warning: String
    """
    Whether this permission is assignable by the current viewer.
    """
    isAssignableByViewer: Boolean!
  }

  type PermissionGroup {
    id: ID! @tag(name: "public")
    title: String! @tag(name: "public")
    permissions: [Permission!]! @tag(name: "public")
  }
`;
