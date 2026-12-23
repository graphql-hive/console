---
'hive': patch
---

**Security:** using the refresh token issued at sign-in a second time now ends the session, as it
already did for every later refresh token. Before, it could be used repeatedly until the session was
refreshed a second time.
