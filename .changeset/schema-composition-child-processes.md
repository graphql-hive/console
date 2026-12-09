---
'hive': patch
---

Composition workers of the `schema` service now run as child processes instead of worker threads, and each is limited in the memory of its whole process.

Native Federation composition runs in a Node.js addon. A worker thread stuck in native code cannot be stopped, and its native memory is outside of the worker's JavaScript heap limit, so a composition that needed too much memory, or never finished, could take down the whole service. A child process can always be killed, and its memory is its own: a timed-out composition now kills its worker, and one that needs too much memory fails on its own with "Composition exceeded resource limits", while the other workers keep composing.

- `COMPOSITION_WORKER_MAX_RSS_MB` (default `1536`) limits the resident memory of each composition worker process, the JavaScript heap included. The `schema` service reads it every 100 ms and kills a worker above it; its composition fails with the error code `ERR_WORKER_OUT_OF_MEMORY`.
- `COMPOSITION_WORKER_MAX_OLD_GENERATION_SIZE_MB` is now passed to each worker process as `--max-old-space-size`. A composition beyond it fails with `ERR_WORKER_OUT_OF_MEMORY` as before.
- A worker whose memory stays above half of `COMPOSITION_WORKER_MAX_RSS_MB` after a composition is replaced, returning the memory.
- The memory of the `schema` service should allow every worker to reach its limit, plus what a worker can allocate between two reads: `COMPOSITION_WORKER_COUNT × (COMPOSITION_WORKER_MAX_RSS_MB + 256)`, plus about 512 MB for the main process.
- The `process_*` metrics of the `schema` service, such as `process_resident_memory_bytes`, now only cover the main process.
