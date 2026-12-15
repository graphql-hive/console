---
'@graphql-hive/cli': patch
'hive': patch
---

Update federation composition (`@theguild/federation-composition` 0.29.3, `@graphql-hive/federation-composition-wasm` 0.1.10) with fixes for `@interfaceObject`:

- `INTERFACE_KEY_MISSING_IMPLEMENTATION_TYPE` is reported for every subgraph that has a resolvable `@key` on an interface but does not define all of the interface's implementation types. Previously the check was skipped when any subgraph used `@interfaceObject`, and it could report subgraphs that were not missing any implementation types or whose only interface `@key` is `resolvable: false`.
- `INTERFACE_FIELD_NO_IMPLEM` is reported when an interface implements another interface but lacks a field that an `@interfaceObject` added to the implemented interface. Previously composition succeeded and produced an invalid supergraph.
