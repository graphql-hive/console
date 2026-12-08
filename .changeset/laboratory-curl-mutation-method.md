---
'@graphql-hive/laboratory': patch
---

"Copy as cURL" now keeps mutations on `POST` when "Use GET for queries" is enabled, the same way
the laboratory sends them when running the operation. Previously the copied command sent the
mutation with `GET`, which GraphQL servers reject.

With the setting enabled, subscriptions are now exported with `POST` as well. The laboratory runs
them over SSE or WebSocket, which the copied command does not reproduce with either method.
