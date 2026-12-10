---
'hive': patch
---

Removing a type, changing the kind of an object, input, enum or scalar type, and removing an
interface from an object type are now treated as usage-tracked changes. When such a breaking change
is safe based on usage, the check shows "No usage" instead of "Usage not tracked" and no longer
counts it as not safe. Their usage was already measured on the type; only how the result is shown
changes. A union or interface changing kind stays untracked, because operations that use it only
through fragments on its members do not record it.
