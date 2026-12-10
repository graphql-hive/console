---
'hive': patch
---

The `schema` service now reports how busy its composition workers are while compositions are still waiting or running, not only once they finish, so a pod that queues compositions while others have idle workers can be seen.

New Prometheus metrics of the `schema` service:

- `composition_queued_seconds_total`: compositions waiting for a worker, added up over time. Its `rate()` is the average number of waiting compositions.
- `composition_workers_busy_seconds_total`: workers running a composition, added up over time. Its `rate()` is the average number of busy workers.
- `composition_workers`: the number of composition workers (`COMPOSITION_WORKER_COUNT`).
