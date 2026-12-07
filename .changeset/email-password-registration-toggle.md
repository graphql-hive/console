---
'hive': minor
---

Add the `AUTH_EMAIL_PASSWORD_REGISTRATION` environment variable for disabling sign up with email and password, e.g. for self-hosted instances where everyone should sign in through SSO.

Set `AUTH_EMAIL_PASSWORD_REGISTRATION=0` on both the `server` and the `app` service. The server then rejects new email and password sign ups, and the app no longer shows the sign up form. If GitHub, Google and Okta are disabled as well, the "Sign up" link is hidden too, even with SSO enabled, as SSO users get their account when they first sign in. Users that already have an email and password account can still sign in. The default is `1`, which keeps the current behaviour.

An organization owner still has to use email and password authentication, so create the owner account before setting `AUTH_EMAIL_PASSWORD_REGISTRATION=0`.
