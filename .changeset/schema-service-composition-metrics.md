---
'hive': patch
---

Add schema service metrics for composition latency by composer, peak memory and worst-case queue wait.

- `composition_total_duration_ms` and `composition_worker_duration_ms` have a `composition` label: `native`, `v1` or `external` for federation, `single` or `stitching`, and `unknown` for a federation composition that failed before a composer was chosen.
- New `composition_worker_memory_peak_bytes{memory, composition}`: the largest JS heap (`heap`) or WebAssembly (`wasm`) memory peak of a composition since the last scrape. `max_over_time()` of it is the exact peak in a time range.
- New `composition_queue_wait_peak_ms`: the longest time a composition waited for a worker since the last scrape.
- `composition_queue_duration_ms` uses fine buckets starting at 1 ms, so quantiles of the queue wait are meaningful. Quantiles across the deploy mix the old and new buckets.
