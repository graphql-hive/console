---
'@graphql-hive/cli': patch
'hive': patch
---

Update federation composition (`@theguild/federation-composition` 0.29.2, `@graphql-hive/federation-composition-wasm` 0.1.9) with fixes for `@interfaceObject`:

- Non-entity types implementing an interface can now reach fields of an `@interfaceObject` type in another subgraph, instead of failing with a false-positive `SATISFIABILITY_ERROR`.
- `@shareable` on `@interfaceObject` types and their fields is respected.
- `INVALID_FIELD_SHARING` is reported when a non-shareable field of an interface implementation is also resolved by an `@interfaceObject` type in another subgraph (as a `@key` field or through `@provides`).
- `@override` on fields of `@interfaceObject` types is rejected with `OVERRIDE_COLLISION_WITH_ANOTHER_DIRECTIVE`.
- Fix a crash (`Expected Item to be an interface type`) when a field with `@provides` that returns an `@interfaceObject` type is defined before that type.
