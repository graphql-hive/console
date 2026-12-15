---
'hive': patch
---

When an argument or input field becomes required, an active app deployment is flagged only if one of
its documents passes the input type (for an input field) or selects the field (for an argument)
without setting the argument or input field to a literal. When the argument or input field has a
default value, a document is flagged only if it passes the argument or input field as `null` or
through a variable, because the default applies when it is omitted. A document that passes a
variable is flagged because uploaded documents carry no variable values, whereas reported usage
counts a variable that was not null as set for an argument or for a field inside an input object
literal; an input object passed whole in a variable counts as not setting its fields unless
`processVariables` is enabled. A document uploaded before app deployments recorded the types their
documents use carries the input field but not its input type; it is still flagged when it passes the
input field as `null` or through a variable, or at all when the new type does not accept every value
the old one did (such as `String` → `Int!`), and never when it leaves the input field out.
Previously a document was flagged when it contained the argument or input field, and missed when it
left the argument or input field out.
