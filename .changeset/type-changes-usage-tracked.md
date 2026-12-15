---
'hive': patch
---

Removing a type and changing the kind of an object, input or enum type are now treated as
usage-tracked changes. When such a breaking change is safe based on usage, the check shows "No
usage" instead of "Usage not tracked" and no longer counts it as not safe. Their usage was already
measured on the type; only how the result is shown changes. A union or interface changing kind
stays untracked, because operations that use it only through fragments on its members do not
record it, and so does a scalar changing kind, because a scalar used only as a field's type is
never recorded. Removing an interface from an object type also stays untracked: the operations it
breaks spread a fragment on the interface inside a selection of the object type, which records the
interface, not the object type.
