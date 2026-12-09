---
'hive': patch
---

Native Federation composition in the `schema` service now runs as WebAssembly (`@graphql-hive/federation-composition-wasm`) instead of a native Node.js addon, and each composition worker limits its memory.

A native addon allocates outside of the worker's JavaScript heap limit, and a worker stuck in native code cannot be stopped. A composition that needed too much memory, or never finished, could take down the whole service. WebAssembly memory belongs to its worker, and a worker running WebAssembly can be terminated like one running JavaScript. A timed-out composition now stops its worker again, and one that needs too much memory fails on its own with "Composition exceeded resource limits", while the other workers keep composing.

- `COMPOSITION_WORKER_WASM_MEMORY_LIMIT_MB` (default `1024`) limits the WebAssembly memory of each composition worker. A composition beyond it fails with the error code `ERR_WASM_MEMORY_LIMIT`, and its worker is replaced.
- WebAssembly memory never shrinks, so a worker whose WebAssembly memory grew above a quarter of the limit is replaced after its composition, returning the memory.
- The memory of the `schema` service should allow every worker to reach both of its limits: `COMPOSITION_WORKER_COUNT × (COMPOSITION_WORKER_MAX_OLD_GENERATION_SIZE_MB + COMPOSITION_WORKER_WASM_MEMORY_LIMIT_MB)`, plus about 512 MB for the main thread.

Composition results are the same. WebAssembly composes about 1.6 times slower than the native addon, and still faster than composition before the native addon.
