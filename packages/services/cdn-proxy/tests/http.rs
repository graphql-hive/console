//! The real thing over real sockets: a mock CDN, the proxy with a disk store,
//! and a client acting as a router.

use std::sync::atomic::{AtomicBool, AtomicU32, Ordering};
use std::sync::Arc;
use std::time::Duration;

use axum::extract::{Request, State};
use axum::http::StatusCode;
use axum::response::{IntoResponse, Response};
use hive_cdn_proxy::core::Config;
use hive_cdn_proxy::server::{serve, Settings};

#[derive(Default)]
struct Cdn {
    version: AtomicU32,
    down: AtomicBool,
    /// An edge or firewall block: 403 with no word about the key.
    blocked: AtomicBool,
    hits: AtomicU32,
}

async fn cdn(State(cdn): State<Arc<Cdn>>, req: Request) -> Response {
    cdn.hits.fetch_add(1, Ordering::SeqCst);
    if cdn.down.load(Ordering::SeqCst) {
        return StatusCode::BAD_GATEWAY.into_response();
    }
    if cdn.blocked.load(Ordering::SeqCst) {
        return (StatusCode::FORBIDDEN, "blocked").into_response();
    }
    if req
        .headers()
        .get("x-hive-cdn-key")
        .and_then(|v| v.to_str().ok())
        != Some("good")
    {
        // what the CDN sends for a bad key
        let body =
            r#"{"code":"INVALID_AUTH_KEY","error":"Hive CDN authentication key is invalid"}"#;
        return (StatusCode::FORBIDDEN, body).into_response();
    }
    let etag = format!("\"v{}\"", cdn.version.load(Ordering::SeqCst));
    if req
        .headers()
        .get("if-none-match")
        .and_then(|v| v.to_str().ok())
        == Some(etag.as_str())
    {
        return StatusCode::NOT_MODIFIED.into_response();
    }
    let body = format!("sdl {}", etag.trim_matches('"'));
    ([("etag", etag)], body).into_response()
}

async fn start_cdn() -> (Arc<Cdn>, String) {
    let state = Arc::new(Cdn::default());
    state.version.store(1, Ordering::SeqCst);
    let listener = tokio::net::TcpListener::bind("127.0.0.1:0").await.unwrap();
    let url = format!("http://{}", listener.local_addr().unwrap());
    let app = axum::Router::new().fallback(cdn).with_state(state.clone());
    tokio::spawn(async move { axum::serve(listener, app).await });
    (state, url)
}

async fn start_proxy(
    upstream: &str,
    dir: &std::path::Path,
) -> (String, tokio::task::JoinHandle<std::io::Result<()>>) {
    let listener = tokio::net::TcpListener::bind("127.0.0.1:0").await.unwrap();
    let url = format!("http://{}", listener.local_addr().unwrap());
    let settings = Settings {
        upstream: upstream.parse().unwrap(),
        upstream_timeout: Duration::from_secs(2),
        store: Some(hive_cdn_proxy::store::Store::local(dir).unwrap()),
        cfg: Config {
            fresh: Duration::from_millis(300),
            retry_min: Duration::from_millis(100),
            retry_max: Duration::from_millis(200),
            ..Config::default()
        },
    };
    (url, tokio::spawn(serve(listener, settings)))
}

async fn get(proxy: &str, key: &str, etag: Option<&str>) -> (u16, Option<String>, String) {
    let mut req = reqwest::Client::new()
        .get(format!("{proxy}/artifacts/v1/target/supergraph"))
        .header("x-hive-cdn-key", key);
    if let Some(etag) = etag {
        req = req.header("if-none-match", etag);
    }
    let resp = req.send().await.unwrap();
    let status = resp.status().as_u16();
    let etag = resp
        .headers()
        .get("etag")
        .map(|v| v.to_str().unwrap().to_string());
    (status, etag, resp.text().await.unwrap())
}

#[tokio::test]
async fn serves_caches_survives_an_outage_and_a_restart() {
    let dir = std::env::temp_dir().join(format!("hive-cdn-proxy-test-{}", std::process::id()));
    let _ = std::fs::remove_dir_all(&dir);
    let (cdn, cdn_url) = start_cdn().await;
    let (proxy, server) = start_proxy(&cdn_url, &dir).await;

    // first read goes to the CDN, and the CDN's ETag comes through unchanged
    let (status, etag, body) = get(&proxy, "good", None).await;
    assert_eq!(
        (status, etag.as_deref(), body.as_str()),
        (200, Some("\"v1\""), "sdl v1")
    );
    assert_eq!(cdn.hits.load(Ordering::SeqCst), 1);

    // polls with the current ETag get 304 from memory; ten of them cost the CDN nothing
    for _ in 0..10 {
        assert_eq!(get(&proxy, "good", Some("\"v1\"")).await.0, 304);
    }
    assert_eq!(cdn.hits.load(Ordering::SeqCst), 1);

    // a wrong key never sees the cached copy
    assert_eq!(get(&proxy, "bad", None).await.0, 401);

    // a publish reaches routers once the copy goes stale
    cdn.version.store(2, Ordering::SeqCst);
    let mut seen = String::new();
    for _ in 0..50 {
        tokio::time::sleep(Duration::from_millis(100)).await;
        let (status, _, body) = get(&proxy, "good", Some("\"v1\"")).await;
        if status == 200 {
            seen = body;
            break;
        }
    }
    assert_eq!(seen, "sdl v2");

    // the CDN goes down: routers keep getting the last good copy
    cdn.down.store(true, Ordering::SeqCst);
    tokio::time::sleep(Duration::from_millis(400)).await;
    assert_eq!(get(&proxy, "good", Some("\"v2\"")).await.0, 304);
    let (status, _, body) = get(&proxy, "good", None).await;
    assert_eq!((status, body.as_str()), (200, "sdl v2"));

    // the proxy restarts during the outage: a new pod still gets v2, from disk
    server.abort();
    let (proxy, _server) = start_proxy(&cdn_url, &dir).await;
    let (status, etag, body) = get(&proxy, "good", None).await;
    assert_eq!(
        (status, etag.as_deref(), body.as_str()),
        (200, Some("\"v2\""), "sdl v2")
    );

    // without the store it would have had nothing
    let empty = dir.join("nothing-here");
    let (bare, _bare_server) = start_proxy(&cdn_url, &empty).await;
    assert_eq!(get(&bare, "good", None).await.0, 503);

    let _ = std::fs::remove_dir_all(&dir);
}

#[tokio::test]
async fn only_a_bad_key_counts_as_revoked() {
    let dir = tempfile::tempdir().unwrap();
    let (cdn, cdn_url) = start_cdn().await;
    let (proxy, _server) = start_proxy(&cdn_url, dir.path()).await;
    assert_eq!(get(&proxy, "good", None).await.0, 200);

    // a 403 that isn't about the key is an outage: the copy stays
    cdn.blocked.store(true, Ordering::SeqCst);
    tokio::time::sleep(Duration::from_millis(400)).await;
    let (status, _, body) = get(&proxy, "good", None).await;
    assert_eq!((status, body.as_str()), (200, "sdl v1"));

    // the CDN's bad-key answer is passed on as a 401
    cdn.blocked.store(false, Ordering::SeqCst);
    assert_eq!(get(&proxy, "bad", None).await.0, 401);
}

#[tokio::test]
async fn only_reads_are_proxied() {
    let dir = tempfile::tempdir().unwrap();
    let (cdn, cdn_url) = start_cdn().await;
    let (proxy, _server) = start_proxy(&cdn_url, dir.path()).await;
    let post = reqwest::Client::new()
        .post(format!("{proxy}/artifacts/v1/target/supergraph"))
        .header("x-hive-cdn-key", "good")
        .send()
        .await
        .unwrap();
    assert_eq!(post.status().as_u16(), 405);
    assert_eq!(cdn.hits.load(Ordering::SeqCst), 0);
}
