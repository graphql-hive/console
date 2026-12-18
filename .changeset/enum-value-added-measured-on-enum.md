---
'hive': patch
---

An enum value added to an existing enum, which is a dangerous change, is now measured by the usage
of its enum type when the target fails on `ENUM_VALUE_ADDED`, as an added argument is. The check
passes when no operation and no active app deployment reads or passes the enum (app deployment
documents uploaded before they recorded types never match); previously the check always failed. The
change's `breakingChangeSchemaCoordinate` is now the enum type, also in webhook payloads.
