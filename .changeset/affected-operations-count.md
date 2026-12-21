---
'hive': patch
---

On a schema check, the number of operations an affected app deployment has for a breaking change
now counts every document of the deployment that the change matched. It was capped at 5, the size
of the sample listed with it, on the check page, on the affected-deployments page and in
`totalAffectedOperations` of the public API. Checks recorded earlier keep the sample size.
