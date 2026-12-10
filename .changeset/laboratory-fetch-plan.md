---
'@graphql-hive/laboratory': minor
---

The query plan tab renders Hive Router's plan format, a flat list of fetches (`kind: "FetchPlan"`
in `extensions.queryPlan`).

- Text shows one card per fetch: its subgraph and kind, the fetches it needs and where its data
  goes, then the GraphQL it sends (the operation, or the input and output of each entity call).
  Deferred parts follow, with the fetches that serve them and what they deliver.
- Visual draws each fetch as a node, linked to the fetches it needs. Deferred fetches are marked.

Plans in the `QueryPlan` tree format render as before.
