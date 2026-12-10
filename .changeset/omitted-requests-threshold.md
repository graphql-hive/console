---
'hive': patch
---

When an argument or input field only becomes non-null (for example `String` to `String!`), the
change is safe based on usage unless the requests that would fail reach the conditional breaking
change threshold: those that omit the argument or input field, or pass `null` for it when it has a
default value. Previously the change was safe based on usage only when every request set the
argument or input field, regardless of the threshold.
