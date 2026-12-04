---
'hive': patch
---

Approving a failed schema check through the GraphQL API no longer loads the SDLs and schema changes
of the check unless the mutation's selection reads them.
