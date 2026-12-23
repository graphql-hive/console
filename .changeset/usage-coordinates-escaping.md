---
'hive': patch
---

**Security:** schema coordinates in usage reports are now escaped before they are written to
ClickHouse. Before, anyone with a usage reporting access token could forge operation records for a
target in another project or organization by reporting a crafted coordinate and knowing the target's
ID. A coordinate containing a quote could also cause operation records reported by others to be
dropped.
