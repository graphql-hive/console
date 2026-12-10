---
'hive': patch
---

An input field added with a default, which is a dangerous change, is now measured by the usage of
its input type when the target fails on `INPUT_FIELD_ADDED`, as an added argument is. The check
passes when no operation and no active app deployment uses the input type; previously the check
always failed. An added required input field that is safe based on usage now shows "No usage"
instead of "Usage not tracked". For every added input field, the change's
`breakingChangeSchemaCoordinate` is now the input type.
