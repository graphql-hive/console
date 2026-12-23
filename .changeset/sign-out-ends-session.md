---
'hive': patch
---

**Security:** signing out now ends the session on the server. Before, only the cookies were removed
from the browser, so a copy of the access or refresh token stayed usable until it expired.
