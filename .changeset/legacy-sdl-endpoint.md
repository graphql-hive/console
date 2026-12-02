---
'hive': minor
---

Add an endpoint at `/sdl/v1` that serves SDLs only stored in the database through signed URLs
(`LegacySdlUrlSigner`), so every stored SDL can be downloaded by URL, also those written before SDLs
were stored in S3. It covers the composite schema, supergraph and base schema of schema versions
(including legacy contract versions), pushed subgraph schemas, the SDLs of schema checks and
contract checks (including baselines and SDLs stored inline by checks created before Nov 2023),
schema revisions and the base schema of a target.

The signing key is derived from `ENCRYPTION_SECRET`. URLs expire after 24 to 48 hours. Set
`SDL_URL_FALLBACK_BASE_URL` to serve the URLs from another origin, e.g. the SDL proxy of the CDN
worker (default: `GRAPHQL_PUBLIC_ORIGIN`).
