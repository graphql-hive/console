---
'hive': patch
---

**Security:** a sign-in identity is no longer linked automatically to an existing account with the
same email address unless its email address is proven at sign-in. Before, anyone could sign in to an
existing account by creating an OIDC integration in their own organization whose identity provider
asserts the account's email address, or by signing up with email and password using it. With
`AUTH_REQUIRE_EMAIL_VERIFICATION` disabled this needed no interaction of the account owner, and with
it enabled a single click on the verification email.

An identity is linked automatically if GitHub or Google report its email address as verified, if
the OIDC integration verified the domain of its email address, if an email and password identity
verified its email address, or for the Okta integration configured for the instance. Otherwise,
signing in fails with an explanation and the owner of the existing account receives an email. The
link is only added after the owner signs in with a method they already use and confirms it on the
linked page, which shows the sign-in method and the organization that configured the identity
provider. The owner can also discard the request. After a GitHub, Google, Okta or OIDC sign-in, the
page waits for the confirmation and then offers to sign in again.

Self-hosted instances must have an email provider configured for the confirmation email. Links
created before this change are kept. They can be reviewed with:

```sql
SELECT "u"."email", "uli"."identity_id", "uli"."created_at"
FROM "users_linked_identities" "uli"
INNER JOIN "users" "u" ON "u"."id" = "uli"."user_id"
WHERE "uli"."identity_id" <> "u"."supertoken_user_id"
ORDER BY "uli"."created_at" DESC;
```
