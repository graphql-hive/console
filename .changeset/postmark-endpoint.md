---
'hive': minor
---

Add the optional `EMAIL_PROVIDER_POSTMARK_ENDPOINT` environment variable to the `workflows` service.
It sets the base URL the `postmark` email provider sends to, so self-hosted installations can use
their own Postmark-compatible email service. The default is still `https://api.postmarkapp.com`.

```
EMAIL_PROVIDER=postmark
EMAIL_PROVIDER_POSTMARK_ENDPOINT=http://mail-proxy.internal:8080
```
