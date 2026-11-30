---
'hive': minor
---

Schema SDLs are now also stored in the primary S3 bucket, deduplicated by their contents per
organization. Each SDL written by a schema publish, delete, promotion, check or push is stored once
under `sdl/<organization id>/sha256/<sha256 of the SDL>`, so all SDLs of an organization can be
deleted by their key prefix. The SDL is still stored in the database as well, so existing data is
not migrated. The mirror bucket is not written, as it is only needed for the artifacts served
through the CDN.

A schema publish, delete, check or push now fails if the SDL cannot be written to the primary S3
bucket.
