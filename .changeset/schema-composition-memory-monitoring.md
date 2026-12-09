---
'hive': patch
---

The `schema` service now measures the peak memory of every composition, relative to the limits of its composition worker, so compositions that are close to failing with "Composition exceeded resource limits" can be noticed before they fail. Both the JavaScript heap (`COMPOSITION_WORKER_MAX_OLD_GENERATION_SIZE_MB`) and the resident memory of the worker process, native composition included (`COMPOSITION_WORKER_MAX_RSS_MB`), are measured.

New Prometheus metrics of the `schema` service, by composition type and by memory (`heap` or `rss`):

- `composition_worker_memory_peak_ratio`: histogram of the peak memory of each composition relative to its limit.
- `composition_worker_memory_near_limit_total`: compositions whose memory peaked at 80% of its limit or more.
- `composition_worker_out_of_memory_total`: compositions that exceeded a limit.

With Sentry configured, the `server` service reports a composition that exceeds a limit as an error, and one that reaches 80% of it as a warning, with the organization, project and target, the composition type, the size of the subgraphs, and a link to the subgraphs written to S3 for debugging.

The `COMPOSITION_WORKER_TRACK_MEMORY_USAGE` environment variable of the `schema` service is removed: the memory of every composition is now measured. Its measurement, the heap after a composition minus the heap before it, missed the peak during the composition.
