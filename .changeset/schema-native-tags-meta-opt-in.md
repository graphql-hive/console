---
'hive': patch
---

Process less SDL in JavaScript during federation composition in the schema service.

- With native composition, the tags of the supergraph come from the composition instead of parsing and traversing the composed supergraph.
- Subgraph SDL is minified and its descriptions are trimmed without parsing it. With native composition, a subgraph is only parsed in JavaScript if it uses `@meta`.
- `@meta` metadata is only extracted from subgraphs that reference the Hive spec (`@link(url: "https://specs.graphql-hive.com/hive/v1.0", import: ["@meta"])`). A `@meta` directive in a subgraph that does not link the spec is no longer collected as metadata.
