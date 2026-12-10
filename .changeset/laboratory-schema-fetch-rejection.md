---
'@graphql-hive/laboratory': patch
---

A failed schema introspection no longer raises an unhandled promise rejection in the host page. The error is still shown as a toast and schema polling still stops.
