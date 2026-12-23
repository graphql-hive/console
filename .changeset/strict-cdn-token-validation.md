---
'hive': patch
---

**Security:** a CDN access token can no longer be used to read the artifacts of another target.
Before, anyone with a CDN access token could read the CDN artifacts, such as the schema and
supergraph, of a target in another project or organization by modifying the key ID within the token
and knowing the target's ID. Tokens with a malformed key ID are now rejected. Existing tokens issued
by Hive are not affected.
