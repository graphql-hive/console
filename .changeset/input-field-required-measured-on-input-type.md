---
'hive': patch
---

Conditional breaking changes measure an input field made required (for example `String` to
`String!`) by the usage of its input type. Usage was looked up on the input field itself, so
operations that pass the input type without setting the field were not counted and the change was
marked safe based on usage.

The affected operations and clients shown for an argument or input field made required now come
from its field or input type, so they include the operations that omit the argument or input field
and leave out the operations that set it, matching the per-target request counts.
