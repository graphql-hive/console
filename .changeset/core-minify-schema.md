---
'@graphql-hive/core': minor
'@graphql-hive/cli': patch
---

Add `minifySchema`, which minifies SDL and trims its descriptions without building an AST. The CLI now uses it from `@graphql-hive/core`.
