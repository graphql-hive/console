---
'hive': minor
---

Native Federation v2 composition now runs on [`@graphql-hive/federation-composition-napi`](https://www.npmjs.com/package/@graphql-hive/federation-composition-napi), the Rust port of `@theguild/federation-composition`, instead of the JavaScript library. It produces the same supergraph, public API schema and composition errors, and composes about 7x faster while using a fraction of the memory. Schema checks and publishes of projects using native Federation v2 composition are faster, especially for large graphs and targets with contracts.

The `schema` service ships prebuilt binaries for Linux (x64 and arm64, glibc) and macOS (arm64), and the official Docker images are covered. Self-hosters running the `schema` service outside of the official images on another platform (for example Alpine/musl or Windows) can no longer use native Federation v2 composition.

The `schema` service exposes a new Prometheus histogram, `composition_federation_duration_ms`, with the time spent composing a federated supergraph and its contracts, labelled by composition path (`native`, `v1` or `external`) and whether contracts were composed.
