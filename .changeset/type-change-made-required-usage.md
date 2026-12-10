---
'hive': patch
---

Conditional breaking changes measure an argument or input field whose type changes and becomes
required at once (for example `String` to `Int!`) on its input type, or on its field for an
argument. Operations that omitted the argument or input field were not counted, so the change could
be marked safe based on usage.
