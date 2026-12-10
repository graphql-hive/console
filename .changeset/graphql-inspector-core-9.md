---
'hive': patch
---

Upgrade `@graphql-inspector/core` to version 9.

Schema change messages now name schema elements with schema coordinates. For example,
`Field 'a' was removed from object type 'Query'` is now `Object field 'Query.a' was removed`, and
`Type for argument 'id' on field 'Query.user' changed from 'ID' to 'ID!'` is now
`Argument 'Query.user(id:)' changed type from 'ID' to 'ID!'`. Messages are built from the stored
change, so the new wording also applies to changes recorded before the upgrade, everywhere a message
is shown: schema checks and versions, CLI output, alert notifications and webhook payloads. Update
anything that matches on message text.

Deprecating an argument or input field, and adding, changing or removing its deprecation reason, is
now reported as its own change, the same way field deprecations already are. Schema checks and
publishes report it instead of a directive usage change, and the changes computed for a schema
proposal report it in addition to one. These changes are safe. The `SchemaChangeType` enum in the GraphQL API has
ten new values for them: `FIELD_ARGUMENT_DEPRECATION_ADDED`, `FIELD_ARGUMENT_DEPRECATION_REMOVED`,
`FIELD_ARGUMENT_DEPRECATION_REASON_ADDED`, `FIELD_ARGUMENT_DEPRECATION_REASON_CHANGED`,
`FIELD_ARGUMENT_DEPRECATION_REASON_REMOVED`, and the matching `INPUT_FIELD_DEPRECATION_*` values.
