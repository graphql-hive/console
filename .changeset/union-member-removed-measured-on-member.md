---
'hive': patch
---

A union member removed from a union is now measured by the usage of the removed member type, for
reported usage and app deployments. It was measured on the union, which operations that only spread
fragments on its members (for example `... on Video { src }`) never record, so removing a member
those operations use could be marked safe based on usage. The change's
`breakingChangeSchemaCoordinate` is now the removed member type, also in webhook payloads.
