/** The `users` subgraph before a change, written to match the coordinate fixtures. */
export const usersSdlBefore = `"""
A person who can sign in.
"""
type User @key(fields: "id") {
  id: ID!
  displayName: String!
  fullName: String @deprecated(reason: "Use displayName")
  legacyId: Int
  email: String!
  role: Role!
  organizations(first: Int = 10): [Organization!]!
}

type Organization @key(fields: "id") {
  id: ID!
  slug: String!
  plan: Plan @deprecated(reason: "Use subscription.plan")
  members: [User!]!
}

enum Role {
  ADMIN
  MEMBER
  VIEWER
}

enum Plan {
  HOBBY
  PRO
  ENTERPRISE
}

type Query {
  me: User
  user(id: ID!): User
  organization(slug: String!): Organization
}
`;

/** The same subgraph after: a field removed, an argument changed, a value and a field added. */
export const usersSdlAfter = usersSdlBefore
  .replace('  legacyId: Int\n', '')
  .replace('organizations(first: Int = 10)', 'organizations(first: Int! = 20)')
  .replace('  VIEWER\n', '  VIEWER\n  BILLING\n')
  .replace('  members: [User!]!\n', '  members: [User!]!\n  createdAt: String!\n');
