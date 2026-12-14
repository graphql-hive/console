---
'hive': patch
---

A union member removed from a union is now measured by the usage of the removed member type, for
reported usage and app deployments. It was measured on the union, which operations that only spread
fragments on its members (for example `... on Video { src }`) never record, so removing a member
those operations use could be marked safe based on usage. App deployment documents uploaded before
they recorded types carry neither the union nor the member type, so they still do not match. A union
member removal that is safe based on usage now shows "No usage" instead of "Usage not tracked", also
on checks and schema versions recorded earlier, whose verdict was taken on the union. On a check,
the links from an affected app deployment to its operations now filter by the coordinate the
deployment was matched on: the member type, the field of an added argument or the input type of an
added input field. The change's `breakingChangeSchemaCoordinate` is now the removed member type,
also in webhook payloads.
