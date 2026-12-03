---
'hive': patch
---

Fix spurious "Failed to extend lock" warnings and errors after a schema publish released its lock while a lock extension was still in flight. Lock errors are now logged with the request id.
