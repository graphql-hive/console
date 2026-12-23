---
'hive': minor
---

**Security:** Prevent organization OIDC integrations from being used to read responses from services within the private network of a Hive instance.

- Token and user info endpoints that point to a private, loopback or link-local address are blocked.
- These endpoints can no longer be saved with a private IP address or `localhost`, unless the host is
  allowed. This also applies when using the request broker.
- Redirects from these endpoints are no longer followed. Configure the final URL instead.
- Requests to these endpoints time out after 10 seconds, and responses are limited to 1 MiB.
- The OIDC debug log no longer contains response bodies. It shows the OAuth error of the token endpoint and the property names received from the user info endpoint.
- OIDC endpoints must be `http` or `https` URLs.

The address check when connecting and the redirect change do not apply to requests sent through the request broker.

**Action required for self-hosting:** If your OIDC provider runs within your private network, organization members can not sign in through it until you allow its host on the `server` service:

```
AUTH_ORGANIZATION_OIDC_ALLOWED_PRIVATE_HOSTS=keycloak.internal,10.0.0.5
```
