---
'hive': minor
---

Add the `AUTH_EMAIL_PASSWORD_REGISTRATION` environment variable for disabling sign up with email and password, e.g. for self-hosted instances where everyone should sign in through SSO.

Set `AUTH_EMAIL_PASSWORD_REGISTRATION=0` on both the `server` and the `app` service. The server then rejects new email and password sign ups, and the app no longer shows the sign up form (or the "Sign up" link, if no other sign up method is enabled). Users that already have an email and password account, such as organization admins, can still sign in. The default is `1`, which keeps the current behaviour.
