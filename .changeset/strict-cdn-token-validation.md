---
'hive': patch
---

Stricter validation of CDN access tokens. Tokens with a malformed key ID are now rejected. Existing tokens issued by Hive are not affected.
