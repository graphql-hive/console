---
'@graphql-hive/cli': patch
'hive': patch
---

Update federation composition (`@theguild/federation-composition` 0.30.0, `@graphql-hive/federation-composition-wasm` 0.1.11):

- Support `@link(url: "https://specs.apollo.dev/federation/v2.14")`. Previously a subgraph linking v2.14 failed with `UNKNOWN_FEDERATION_LINK_VERSION`.
- Only directives merged with `@composeDirective` are checked for matching names and features across subgraphs, and only their features are linked in the supergraph. Previously a directive imported from a custom feature but not composed could fail composition with `DIRECTIVE_COMPOSITION_ERROR`.
- `DIRECTIVE_COMPOSITION_ERROR` is reported when a directive composed with `@composeDirective` is not defined in any subgraph on the latest version of its feature. Previously composition succeeded.
- `INTERFACE_OBJECT_USAGE_ERROR` is reported when a Federation 2 subgraph uses `@interfaceObject` on a type and a Federation 1 subgraph defines `@key` on an interface with the same name. Previously composition succeeded.
- `INVALID_LINK_DIRECTIVE_USAGE` is reported for name conflicts between linked features and their imports. Previously composition succeeded.
