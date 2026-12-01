---
'hive': patch
---

Update `@theguild/federation-composition` to `0.28.0`.

Contracts of projects using native Federation v2 composition are now derived from the already
composed supergraph instead of composing the tag-filtered subgraphs from scratch for every contract.
This makes schema checks and publishes of targets with contracts faster.
