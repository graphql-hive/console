---
'@graphql-hive/core': patch
'@graphql-hive/apollo': patch
'@graphql-hive/envelop': patch
'@graphql-hive/yoga': patch
'@graphql-hive/gateway-plugin-console-sdk': patch
'@graphql-hive/cli': patch
'hive': patch
---

Record the input type of an empty input object in usage reports and app deployment documents, whether passed as a literal (`filter: {}`) or, with `processVariables`, as a variable value. Schema checks now count these operations for changes they break, such as an input type becoming an enum or a required input field being added. An empty object passed to a custom scalar now records the scalar, as a non-empty one already did. An operation whose only use of a type is an empty object gets a new hash in Insights.
