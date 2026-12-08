---
'hive': patch
---

Fix schema checks and publishes of large graphs failing with "Composition exceeded resource limits" (`ERR_WORKER_OUT_OF_MEMORY`) after the switch to native Federation v2 composition through `@graphql-hive/federation-composition-napi`.

The memory a native composition holds outside of the JavaScript heap is now freed as soon as the composition finishes instead of on the next garbage collection, which keeps the memory footprint of the `schema` service lower when it composes often.

The `schema` service now parses SDL without location information, which it never reads, and only parses the supergraph and public API schema of a native composition when they are used. Contracts no longer parse either. This reduces the memory a composition needs by up to 40% for large graphs, for all composition types (federation, stitching and single schema).
