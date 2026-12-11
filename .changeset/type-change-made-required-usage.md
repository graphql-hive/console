---
'hive': patch
---

Conditional breaking changes measure an argument or input field whose type changes and becomes
required at once (for example `String` to `Int!`) on its input type, or on its field for an
argument, when it has no default value. Operations that omitted the argument or input field were not
counted, so the change could be marked safe based on usage. With a default value it is measured on
the argument or input field itself, and every operation that passes it counts, because a value of
the old type is not valid for the new one. A change that makes the value required while only
loosening nullability inside it, for example `[String!]` to `[String]!`, still counts only the
operations that omit it.
