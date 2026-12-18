---
'@graphql-hive/laboratory': patch
---

Queries with `@defer` or `@stream` now show their response. The response arrives in parts, and the
laboratory only kept parts for subscriptions, so these runs never made it to history. The parts are
now read to the end and shown as one merged response, with its query plan.
