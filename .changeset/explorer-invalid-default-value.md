---
'hive': patch
---

Fix the schema explorer, the unused schema, the deprecated schema and the schema coordinate insights failing to load for a schema version with an invalid default value inside an input object default, for example `order: Order! = { field: "name" }` where `Order` has no `field` field. Building the explorer snapshot of such a version failed, so these pages could not be shown for it. The invalid default value is now left out, and the rest of the schema is shown.

Schemas published or checked now fail composition for such default values, so this only affects schema versions that were stored before default values were validated, or that were composed with an external composition service.
