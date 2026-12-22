# `hive-cdn-proxy`

A pull-through cache in front of the Hive CDN, for router pods running in one cluster. It speaks the
CDN's own HTTP API: point the routers' CDN endpoint at the proxy and change nothing else. It keeps
the supergraphs in use in sync with the CDN in the background, and keeps serving the last good copy
when the CDN is down.

It holds no credentials for Hive. Each router's `X-Hive-CDN-Key` is forwarded to the CDN.

This is a standalone Rust crate. It isn't part of the pnpm workspace.

## Configuration

| Name                          | Required | Description                                                             | Example Value                  |
| ----------------------------- | -------- | ----------------------------------------------------------------------- | ------------------------------ |
| `HIVE_CDN_PROXY_LISTEN`       | No       | Address to serve on. Defaults to `0.0.0.0:4100`                         | `0.0.0.0:4100`                 |
| `HIVE_CDN_PROXY_UPSTREAM`     | No       | CDN base URL. Defaults to `https://cdn.graphql-hive.com`                | `https://cdn.graphql-hive.com` |
| `HIVE_CDN_PROXY_FRESH`        | No       | How long a copy is served before it's checked again. Defaults to `10s`  | `10s`                          |
| `HIVE_CDN_PROXY_STORE_DIR`    | No       | Keep copies in this directory. Can't be combined with S3                | `/var/lib/hive-cdn-proxy`      |
| `HIVE_CDN_PROXY_S3_BUCKET`    | No       | Keep copies in this bucket, with the usual `AWS_*` variables for access | `my-bucket`                    |
| `HIVE_CDN_PROXY_STORE_PREFIX` | No       | Where in the bucket. Defaults to `hive-cdn-proxy/`                      | `hive-cdn-proxy/`              |

Without a store, copies live in memory only and are gone after a restart.

## Development

Install [Rust](https://rustup.rs), then in this directory:

```bash
cargo run
cargo test
```

`tests/sim.rs` simulates routers, proxy replicas, a flaky CDN and a flaky store from random seeds.
Run more seeds after touching `src/core.rs` or `src/store.rs`:

```bash
SIM_SEEDS=20000 cargo test --release --test sim
```

A failure prints its seed. Replay it with a full trace:

```bash
SIM_SEED=882 cargo test --test sim
```
