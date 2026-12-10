---
'hive': patch
---

Fix how conditional breaking changes measure an argument or input field made required (for example
`String` to `String!`).

An input field without a default value is now measured by the usage of its input type. Usage was
looked up on the input field itself, so operations that use the input type without setting the
field were not counted, and the change could be marked safe based on usage while those operations
would fail.

An argument or input field with a default value is measured by its own usage, and only the
operations that pass `null` for it are counted, because the default value applies when it is
omitted. An argument with a default value was measured by the usage of its field, so operations that
omit the argument were counted, and the change could be marked breaking while those operations keep
working.

The affected operations and clients listed for the change now leave out the operations that set
the argument or input field: they are those that pass `null` for it, or omit it when it has no
default value. They were the operations that set it, including those that pass a value and keep
working. In the JavaScript client, unless `processVariables` is enabled, an input object passed in
a variable counts as not setting its fields.

The `meta` of `FIELD_ARGUMENT_TYPE_CHANGED` and `INPUT_FIELD_TYPE_CHANGED` changes, for example in
webhook payloads, now includes `newDefaultValue` when the argument or input field has a default
value. The change id is derived from `meta`, so such a change approved before this release needs to
be approved again in later schema checks.
