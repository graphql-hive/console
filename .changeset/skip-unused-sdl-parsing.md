---
'hive': patch
---

The `server` service no longer parses the stored SDL of subgraphs just to send it to the composition
when composing schemas via `schemaCompose`, when composing older schema versions and when checking
the native Federation compatibility of a target. This reduces CPU and memory usage of these
operations for large projects with many subgraphs.
