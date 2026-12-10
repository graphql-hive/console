---
'hive': patch
---

Native Federation composition in the `schema` service now runs as WebAssembly (`@graphql-hive/federation-composition-wasm`) instead of a Node.js addon, and its memory is limited in each composition worker thread.

The addon's memory was outside of the worker's JavaScript heap limit, and a worker thread stuck in native code could not be stopped, so a composition that needed too much memory, or never finished, could take down the whole service. WebAssembly memory has a limit of its own per worker thread, and WebAssembly code can be interrupted: a timed-out composition now terminates its worker, and one that needs too much memory fails on its own with "Composition exceeded resource limits" (error code `ERR_WASM_MEMORY_LIMIT`), while the other workers keep composing.

- `COMPOSITION_WORKER_MAX_WASM_MEMORY_MB` (default `1024`) limits the WebAssembly memory of each composition worker thread.
- WebAssembly memory never shrinks, so a worker whose WebAssembly memory grew above half of its limit is replaced after its composition, returning the memory. A worker that exceeded the limit is replaced as well.
- The memory of the `schema` service should allow every worker to reach both of its limits: `COMPOSITION_WORKER_COUNT × (COMPOSITION_WORKER_MAX_OLD_GENERATION_SIZE_MB + COMPOSITION_WORKER_MAX_WASM_MEMORY_MB + 64)`, plus about 512 MB for the main thread.
