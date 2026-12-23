---
'hive': patch
---

**Security:** `Query.clientStatsByTargets` no longer returns client names and request counts of
targets outside the selected project. Before, any user with access to a project could read them for a
target in another project or organization by providing its ID.
