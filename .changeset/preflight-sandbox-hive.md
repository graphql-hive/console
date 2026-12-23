---
'hive': minor
---

**Security** Preflight scripts now run on an isolated origin and can no longer use the viewer's session or read
data stored by the page.

- Requests made with `fetch` inside a preflight script are sent with `Origin: null`. A server that
  only allows specific origins has to allow `null` for the script to read its response. The GraphQL
  request itself is not affected.
- Laboratory asks each user to review a target's preflight script before it first runs in their
  browser, and again whenever someone changes it.
- Self-hosted instances behind a custom Content-Security-Policy have to allow the sandbox, see the
  [`@graphql-hive/laboratory` README](https://github.com/graphql-hive/console/tree/main/packages/libraries/laboratory#isolation).
