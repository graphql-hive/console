---
'hive': patch
---

Fix the rate limit of `Mutation.inviteToOrganizationByEmail`. It allowed 6 invites per 83 minutes per client IP address and was counted before the permission check. It now allows 30 invites per minute per organization, only counts callers that are allowed to invite, and is reported through the `error` field of the mutation result instead of a top-level GraphQL error.
