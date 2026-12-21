---
'hive': patch
---

A union member removed from a union is now measured by the usage of the removed member type, for
reported usage and app deployments. It was measured on the union, which operations that only spread
fragments on its members (for example `... on Video { src }`) never record, so removing a member
those operations use could be marked safe based on usage. App deployment documents uploaded before
they recorded types carry neither the union nor the member type, so they still do not match. A union
member removal that is safe based on usage now shows "No usage" instead of "Usage not tracked", also
on checks and schema versions recorded earlier. Their verdict was taken on the union and is not
re-evaluated, so a removal they marked safe may have been used through fragments on the member. The
change's `breakingChangeSchemaCoordinate` is now the removed member type, also in webhook payloads.

On a check, the links from an affected app deployment to its operations filtered by the change's
path. They now filter by the coordinate whose usage decides the change, and also by the path when it
lies below that coordinate: the member type of a removed union member, the field and the argument of
an added argument, the input type and the input field of an added input field, and for an argument
or input field made required without a default both its field or input type and the argument or
input field itself, which documents uploaded before app deployments recorded types carry. For an
argument or input field made required whose new type still accepts every value the old one did apart
from `null` (such as `String` → `String!`), the linked list also includes documents that set it; the
deployment's own list of affected operations is exact. On checks run before usage was recorded per
target, the link to a target's insights now opens the coordinate whose usage decides the change, as
it already did on newer checks.
