---
'hive': patch
---

Fix the `flushTargetTokenLastUsed` and `purgeTargetTokens` tasks of the `workflows` service failing
with Redis Cluster (`REDIS_CLUSTER_MODE_ENABLED=1`), which left the "Last used" date of target
access tokens empty and kept deleted target tokens in the Redis cache until their TTL ran out.
