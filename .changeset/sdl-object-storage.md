---
'hive': minor
---

Schema SDLs are now also stored in S3, in the primary bucket and the mirror, deduplicated by their
contents per organization. Every SDL written to the database is stored once under
`sdl/<organization id>/sha256/<sha256 of the SDL>`, so all SDLs of an organization can be deleted by
their key prefix:

- schema versions (including contract versions): composite schema, supergraph and base schema
- pushed subgraph schemas (schema log)
- schema checks and contract checks, including their baselines
- schema revisions
- the base schema of a target

The SDL is still stored in the database as well, so existing data is not migrated.

An SDL is not written again for 24 hours after it was written successfully; the server replicas share
this in Redis.

A schema publish, delete, promotion, check, push or base schema update now fails if the SDL cannot
be written to S3.
