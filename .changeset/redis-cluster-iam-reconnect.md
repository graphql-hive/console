---
'hive': patch
---

Fix Redis Cluster with AWS IAM authentication (`REDIS_CLUSTER_MODE_ENABLED=1` and
`REDIS_AWS_IAM_AUTH_ENABLED=1`) not reconnecting after losing Redis more than 15 minutes after
startup.
