---
'@graphql-hive/laboratory': patch
---

"Copy as cURL" now keeps mutations on `POST` when "Use GET for queries" is enabled, the same way
the laboratory sends them when running the operation. Previously the copied command sent the
mutation with `GET`, which GraphQL servers reject.
