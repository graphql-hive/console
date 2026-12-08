---
'@graphql-hive/core': patch
---

Update `@whatwg-node/fetch` to `^0.12.1` to address a vulnerability, and use the global Web Crypto API (`globalThis.crypto`, available in all supported Node.js versions) instead of the `crypto` export that `@whatwg-node/fetch` 0.12 no longer provides.
