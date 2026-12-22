//! Configured by environment variables, all checked before anything starts:
//! - `HIVE_CDN_PROXY_LISTEN`: address to serve on (default `0.0.0.0:4100`)
//! - `HIVE_CDN_PROXY_UPSTREAM`: CDN base URL (default `https://cdn.graphql-hive.com`)
//! - `HIVE_CDN_PROXY_FRESH`: how long a copy is served before it's checked with
//!   the CDN again, like `10s` (default `10s`)
//! - store, at most one of:
//!   - `HIVE_CDN_PROXY_STORE_DIR`: a local directory or a mounted volume
//!   - `HIVE_CDN_PROXY_S3_BUCKET`: credentials and region from the usual `AWS_*`
//!     variables, objects under `HIVE_CDN_PROXY_STORE_PREFIX` (default `hive-cdn-proxy/`)

use std::time::Duration;

use object_store::aws::AmazonS3Builder;
use reqwest::Url;

use hive_cdn_proxy::core::Config;
use hive_cdn_proxy::server::{serve, Settings};
use hive_cdn_proxy::store::Store;

#[tokio::main]
async fn main() -> std::io::Result<()> {
    let (listen, settings) = config().unwrap_or_else(|err| {
        eprintln!("hive-cdn-proxy: {err}");
        std::process::exit(1);
    });
    let listener = tokio::net::TcpListener::bind(&listen).await?;
    eprintln!(
        "hive-cdn-proxy listening on {listen}, upstream {}, fresh {:?}",
        settings.upstream, settings.cfg.fresh
    );
    serve(listener, settings).await
}

fn config() -> Result<(String, Settings), String> {
    let listen = env("HIVE_CDN_PROXY_LISTEN").unwrap_or_else(|| "0.0.0.0:4100".into());
    let upstream =
        env("HIVE_CDN_PROXY_UPSTREAM").unwrap_or_else(|| "https://cdn.graphql-hive.com".into());
    let upstream = Url::parse(&upstream)
        .map_err(|err| format!("HIVE_CDN_PROXY_UPSTREAM={upstream:?} is not a URL: {err}"))?;
    let defaults = Config::default();
    let settings = Settings {
        upstream,
        // shorter than the router's own CDN timeout, so a dead CDN can't outlast the router's wait
        upstream_timeout: Duration::from_secs(10),
        store: store()?,
        cfg: Config {
            fresh: duration("HIVE_CDN_PROXY_FRESH")?.unwrap_or(defaults.fresh),
            ..defaults
        },
    };
    Ok((listen, settings))
}

fn store() -> Result<Option<Store>, String> {
    let dir = env("HIVE_CDN_PROXY_STORE_DIR");
    let bucket = env("HIVE_CDN_PROXY_S3_BUCKET");
    match (dir, bucket) {
        (None, None) => Ok(None),
        (Some(_), Some(_)) => {
            Err("set HIVE_CDN_PROXY_STORE_DIR or HIVE_CDN_PROXY_S3_BUCKET, not both".into())
        }
        (Some(dir), None) => Store::local(dir.as_ref())
            .map(Some)
            .map_err(|err| format!("HIVE_CDN_PROXY_STORE_DIR={dir:?}: {err}")),
        (None, Some(bucket)) => {
            let s3 = AmazonS3Builder::from_env()
                .with_bucket_name(&bucket)
                .build()
                .map_err(|err| format!("S3 bucket {bucket:?}: {err}"))?;
            let prefix =
                env("HIVE_CDN_PROXY_STORE_PREFIX").unwrap_or_else(|| "hive-cdn-proxy/".into());
            Ok(Some(Store::s3(s3, prefix)))
        }
    }
}

fn env(name: &str) -> Option<String> {
    std::env::var(name).ok().filter(|v| !v.is_empty())
}

/// A duration like `10s` or `500ms`.
fn duration(name: &str) -> Result<Option<Duration>, String> {
    let Some(value) = env(name) else {
        return Ok(None);
    };
    humantime::parse_duration(&value)
        .map(Some)
        .map_err(|err| format!("{name}={value:?} is not a duration (like 10s or 500ms): {err}"))
}
