---
'hive': patch
---

When an argument or input field becomes required, an active app deployment is flagged only if one of
its documents passes the input type (for an input field) or selects the field (for an argument)
without setting the argument or input field to a literal. A document that passes a variable instead
is flagged too: uploaded documents carry no variable values, whereas reported usage counts a
variable that was not null as set. Previously a document was flagged when it contained the argument
or input field, and missed when it left the argument or input field out.
