---
'hive': patch
---

When an argument or input field only becomes non-null (for example `String` to `String!`), the
change is safe based on usage unless the requests that omit the argument or input field reach the
conditional breaking change threshold. Previously the change was safe based on usage only when every
request set the argument or input field, regardless of the threshold.
