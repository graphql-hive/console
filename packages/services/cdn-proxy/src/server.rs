//! The I/O around `core`: an HTTP server for routers, an HTTP client for the CDN
//! and an optional store. One task owns the core and feeds it; everything that
//! waits (CDN calls, the store) runs in spawned tasks and reports back.

use std::collections::HashMap;
use std::sync::Arc;
use std::sync::LazyLock;
use std::time::{Duration, Instant, SystemTime, UNIX_EPOCH};

use axum::body::Body;
use axum::extract::{Request, State};
use axum::http::{HeaderMap, HeaderValue, Method, StatusCode};
use axum::response::{IntoResponse, Response};
use reqwest::Url;
use sha2::{Digest, Sha256};
use tokio::sync::{mpsc, oneshot};

use crate::core::{
    Action, CdnKey, Config, ETag, Input, Persistence, Proxy, Record, Reply, ReqId, Time, Upstream,
};
use crate::store::Store;

pub struct Settings {
    /// CDN base URL; the router's request path is appended to it.
    pub upstream: Url,
    pub upstream_timeout: Duration,
    pub store: Option<Store>,
    pub cfg: Config,
}

/// A slow store must not hold routers up: a load that takes longer is a miss,
/// and the CDN is asked instead.
const STORE_TIMEOUT: Duration = Duration::from_secs(2);

/// Writes, deletes and marks, in the order the core asked for them, so a delete
/// can't be undone by a write the core asked for earlier.
type StoreWrites = mpsc::UnboundedSender<Action>;

enum Msg {
    Request {
        path: String,
        cdn_key: CdnKey,
        if_none_match: Option<ETag>,
        tx: oneshot::Sender<Reply>,
    },
    Input(Input),
}

/// Serves until the listener fails.
pub async fn serve(listener: tokio::net::TcpListener, settings: Settings) -> std::io::Result<()> {
    let (tx, rx) = mpsc::unbounded_channel();
    tokio::spawn(drive(settings, tx.clone(), rx));
    let app = axum::Router::new()
        .route("/_proxy/health", axum::routing::get(|| async { "ok" }))
        .fallback(handle)
        .with_state(tx);
    axum::serve(listener, app).await
}

async fn handle(State(tx): State<mpsc::UnboundedSender<Msg>>, req: Request) -> Response {
    // HEAD is answered like GET, without the body
    if req.method() != Method::GET && req.method() != Method::HEAD {
        return StatusCode::METHOD_NOT_ALLOWED.into_response();
    }
    let headers = req.headers();
    let Some(cdn_key) = header(headers, "x-hive-cdn-key") else {
        return StatusCode::UNAUTHORIZED.into_response();
    };
    let (reply_tx, reply_rx) = oneshot::channel();
    let msg = Msg::Request {
        path: req
            .uri()
            .path_and_query()
            .map_or("/", |p| p.as_str())
            .to_string(),
        cdn_key: CdnKey::new(cdn_key),
        if_none_match: header(headers, "if-none-match").map(ETag::new),
        tx: reply_tx,
    };
    if tx.send(msg).is_err() {
        return StatusCode::SERVICE_UNAVAILABLE.into_response();
    }
    let Ok(reply) = reply_rx.await else {
        return StatusCode::SERVICE_UNAVAILABLE.into_response();
    };
    match reply {
        Reply::Ok(version) => ok_response(version),
        Reply::NotModified => StatusCode::NOT_MODIFIED.into_response(),
        Reply::NotFound => StatusCode::NOT_FOUND.into_response(),
        Reply::Unauthorized => StatusCode::UNAUTHORIZED.into_response(),
        Reply::Unavailable => StatusCode::SERVICE_UNAVAILABLE.into_response(),
    }
}

/// The CDN's headers that routers use, passed through unchanged.
fn ok_response(version: Record) -> Response {
    let mut response = Body::from(version.body).into_response();
    let headers = response.headers_mut();
    if let Ok(etag) = HeaderValue::from_str(version.etag.as_str()) {
        headers.insert("etag", etag);
    }
    let published = version
        .published
        .map(|at| httpdate::fmt_http_date(UNIX_EPOCH + Duration::from_millis(at.as_millis())));
    if let Some(date) = published.and_then(|d| HeaderValue::from_str(&d).ok()) {
        headers.insert("last-modified", date);
    }
    response
}

fn header(headers: &HeaderMap, name: &str) -> Option<String> {
    headers.get(name)?.to_str().ok().map(str::to_string)
}

/// A clock that never goes back. It reads as the wall clock at startup and then
/// moves with a monotonic one, so a clock step can't stretch freshness or backoff.
/// It's compared with the store's timestamps only for the 30-day sweep, where
/// drift since startup doesn't matter.
fn now() -> Time {
    static START: LazyLock<(Instant, u64)> = LazyLock::new(|| {
        let wall = SystemTime::now()
            .duration_since(UNIX_EPOCH)
            .unwrap_or_default();
        (Instant::now(), wall.as_millis() as u64)
    });
    let (started, wall) = *START;
    Time::from_millis(wall + started.elapsed().as_millis() as u64)
}

/// Everything the core's actions need to run.
struct Shell {
    upstream: Url,
    client: reqwest::Client,
    store: Option<Arc<Store>>,
    writes: Option<StoreWrites>,
    tx: mpsc::UnboundedSender<Msg>,
    pending: HashMap<ReqId, oneshot::Sender<Reply>>,
}

async fn drive(
    settings: Settings,
    tx: mpsc::UnboundedSender<Msg>,
    mut rx: mpsc::UnboundedReceiver<Msg>,
) {
    let persistence = match settings.store {
        Some(_) => Persistence::Store,
        None => Persistence::MemoryOnly,
    };
    let mut core = Proxy::new(settings.cfg, persistence);
    let client = reqwest::Client::builder()
        .timeout(settings.upstream_timeout)
        .build()
        .expect("http client");
    let store = settings.store.map(Arc::new);
    let writes = store.clone().map(|store| {
        let (writes, mut queue) = mpsc::unbounded_channel();
        let tx = tx.clone();
        tokio::spawn(async move {
            while let Some(action) = queue.recv().await {
                if let Some(input) = run_store(&store, action).await {
                    let _ = tx.send(Msg::Input(input));
                }
            }
        });
        writes
    });
    let mut shell = Shell {
        upstream: settings.upstream,
        client,
        store,
        writes,
        tx,
        pending: HashMap::new(),
    };
    let mut next_id = 0;
    let mut tick = tokio::time::interval(Duration::from_secs(1));
    loop {
        let input = tokio::select! {
            msg = rx.recv() => match msg {
                Some(Msg::Request { path, cdn_key, if_none_match, tx }) => {
                    next_id += 1;
                    let id = ReqId(next_id);
                    shell.pending.insert(id, tx);
                    Input::Request { id, path, cdn_key, if_none_match }
                }
                Some(Msg::Input(input)) => input,
                None => return,
            },
            _ = tick.tick() => Input::Tick,
        };
        for action in core.handle(now(), input) {
            shell.act(action);
        }
    }
}

impl Shell {
    fn act(&mut self, action: Action) {
        match action {
            Action::Reply { id, reply } => {
                if let Some(waiter) = self.pending.remove(&id) {
                    let _ = waiter.send(reply);
                }
            }
            Action::Fetch {
                key,
                fetch,
                cdn_key,
                etag,
            } => {
                let base = self.upstream.as_str().trim_end_matches('/');
                let mut req = self
                    .client
                    .get(format!("{base}{}", key.path))
                    .header("x-hive-cdn-key", cdn_key.as_str());
                if let Some(etag) = etag {
                    req = req.header("if-none-match", etag.as_str());
                }
                let tx = self.tx.clone();
                tokio::spawn(async move {
                    let result = fetch_upstream(req).await;
                    let _ = tx.send(Msg::Input(Input::Upstream { key, fetch, result }));
                });
            }
            action @ (Action::StorePut { .. }
            | Action::StoreTouch { .. }
            | Action::StoreDelete { .. }
            | Action::StoreDeleteCred { .. }) => {
                if let Some(writes) = &self.writes {
                    let _ = writes.send(action);
                }
            }
            action => {
                let Some(store) = self.store.clone() else {
                    return;
                };
                let tx = self.tx.clone();
                tokio::spawn(async move {
                    if let Some(input) = run_store(&store, action).await {
                        let _ = tx.send(Msg::Input(input));
                    }
                });
            }
        }
    }
}

async fn fetch_upstream(req: reqwest::RequestBuilder) -> Upstream {
    let Ok(resp) = req.send().await else {
        return Upstream::Failed;
    };
    match resp.status().as_u16() {
        304 => Upstream::NotModified,
        404 => Upstream::NotFound,
        401 => Upstream::Unauthorized,
        // The CDN rejects a bad key with 403 INVALID_AUTH_KEY. Any other 403 (an edge
        // or firewall block) says nothing about the key, so it's a failure, not a
        // revocation that would delete the key's copies.
        403 => match resp.text().await {
            Ok(body) if body.contains("INVALID_AUTH_KEY") => Upstream::Unauthorized,
            _ => Upstream::Failed,
        },
        200 => {
            let etag = header(resp.headers(), "etag");
            let published = header(resp.headers(), "last-modified")
                .and_then(|date| httpdate::parse_http_date(&date).ok())
                .and_then(|at| at.duration_since(UNIX_EPOCH).ok())
                .map(|since_epoch| Time::from_millis(since_epoch.as_millis() as u64));
            let Ok(body) = resp.bytes().await else {
                return Upstream::Failed;
            };
            // the CDN always sends one; without it, the body's hash still names the version
            let etag = etag.unwrap_or_else(|| {
                let hash: String = Sha256::digest(&body)
                    .iter()
                    .map(|b| format!("{b:02x}"))
                    .collect();
                format!("\"{hash}\"")
            });
            Upstream::Ok(Record {
                etag: ETag::new(etag),
                body,
                published,
            })
        }
        _ => Upstream::Failed,
    }
}

/// Runs one store action, and turns a load into the core's input. Every call is
/// cut off after `STORE_TIMEOUT`; a load cut off is a miss.
async fn run_store(store: &Store, action: Action) -> Option<Input> {
    use tokio::time::timeout;
    match action {
        Action::StoreLoad { key } => {
            let record = timeout(STORE_TIMEOUT, store.load(&key))
                .await
                .ok()
                .flatten();
            return Some(Input::StoreLoaded { key, record });
        }
        // the store times its own steps: a big record gets longer, waiting in line doesn't count
        Action::StorePut { key, record } => {
            if !store.put(&key, &record).await {
                return Some(Input::StoreFailed { key });
            }
        }
        Action::StoreTouch { key } => {
            if !store.touch(&key).await {
                return Some(Input::StoreMissing { key });
            }
        }
        // a delete is never cut short: a half-done one could leave a revoked copy behind
        Action::StoreDelete { key } => store.delete(&key).await,
        // listing a big bucket can take a while; nobody waits on these
        Action::StoreDeleteCred { cred } => store.delete_cred(&cred).await,
        Action::StoreSweep { unused_before } => store.sweep(unused_before).await,
        Action::Reply { .. } | Action::Fetch { .. } => {}
    }
    None
}
