---
'hive': minor
---

The CDN worker can proxy SDL download URLs (`packages/services/cdn-worker/src/sdl-proxy`), so they
expose neither the S3 endpoint nor the API's origin. It is enabled by setting
`SDL_PROXY_BUCKET_ID`, `SDL_PROXY_FALLBACK_BUCKET_ID` and `SDL_PROXY_FALLBACK_API_ORIGIN` on the
worker; the first path segment selects the target (`<cdn origin>/<bucket id>`). Presigned S3 URLs
are forwarded to the bucket, which checks the signature; signed URLs of SDLs stored only in the
database are forwarded to the API's `/sdl/v1` endpoint.
