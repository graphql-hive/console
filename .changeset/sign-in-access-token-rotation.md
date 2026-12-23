---
'hive': patch
---

**Security:** the access token issued at sign-in is now rejected once the session was refreshed, like
every later access token. Before, it stayed valid for its full lifetime of six hours.
