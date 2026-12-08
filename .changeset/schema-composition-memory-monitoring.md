---
'hive': patch
---

The `schema` service now measures the peak JavaScript heap of every composition, relative to the heap limit of its composition worker (`COMPOSITION_WORKER_MAX_OLD_GENERATION_SIZE_MB`), so compositions that are close to failing with "Composition exceeded resource limits" can be noticed before they fail.

New Prometheus metrics of the `schema` service:

- `composition_worker_heap_peak_ratio`: histogram of the peak heap of each composition relative to the limit, by composition type.
- `composition_worker_heap_near_limit_total`: compositions whose heap peaked at 80% of the limit or more.
- `composition_worker_out_of_memory_total`: compositions that exceeded the limit.

With Sentry configured, the `server` service reports a composition that exceeds the limit as an error, and one that reaches 80% of it as a warning, with the organization, project and target, the composition type, the size of the subgraphs, and a link to the subgraphs written to S3 for debugging.

The `COMPOSITION_WORKER_TRACK_MEMORY_USAGE` environment variable of the `schema` service is removed: the memory of every composition is now measured. Its measurement, the heap after a composition minus the heap before it, missed the peak during the composition.
