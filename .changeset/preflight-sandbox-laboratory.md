---
'@graphql-hive/laboratory': minor
'@graphql-hive/render-laboratory': minor
---

**Security** Preflight scripts now run on an isolated origin and can no longer use the viewer's session or read
data stored by the page.

- Requests made with `fetch` inside a preflight script are sent with `Origin: null`. A server that
  only allows specific origins has to allow `null` for the script to read its response. The GraphQL
  request itself is not affected.
- Pages with a Content-Security-Policy have to allow the sandbox, see "Isolation" in the README.
- New `requirePreflightApproval` prop: ask the user before running a script they have not approved.
