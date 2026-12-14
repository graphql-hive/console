---
'@graphql-hive/cli': minor
'hive': minor
---

Support Apollo Federation v2.10 to v2.13 in composition: subgraphs that link them (`@link(url: "https://specs.apollo.dev/federation/v2.13")`) compose in schema checks and publishes, and in `hive dev` for local composition.

Some features of these versions are not supported yet. A subgraph that uses one fails composition with an `UNSUPPORTED_FEATURE` error.

- Apollo Connectors: a subgraph that links `https://specs.apollo.dev/connect`.
- `@cacheTag` (federation v2.12 and later).

Federation versions above v2.13 are still rejected.
