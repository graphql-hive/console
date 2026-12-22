//! The same checks against both store backends: a local directory and S3.

use std::time::{Duration, SystemTime, UNIX_EPOCH};

use bytes::Bytes;
use hive_cdn_proxy::core::{CdnKey, ETag, Key, Record, Time};
use hive_cdn_proxy::store::Store;
use object_store::aws::AmazonS3Builder;

fn record(etag: &str, body: &'static str) -> Record {
    Record {
        etag: ETag::new(etag),
        body: Bytes::from_static(body.as_bytes()),
        published: None,
    }
}

/// Version `v`, published `v` seconds after the epoch.
fn version(v: u64) -> Record {
    Record {
        etag: ETag::new(format!("\"v{v}\"")),
        body: Bytes::from(format!("sdl v{v}")),
        published: Some(Time::from_millis(v * 1_000)),
    }
}

fn now() -> Time {
    let since_epoch = SystemTime::now().duration_since(UNIX_EPOCH).unwrap();
    Time::from_millis(since_epoch.as_millis() as u64)
}

async fn check(store: &Store) {
    let key_1 = CdnKey::new("key-1");
    let a = Key::new("/artifacts/v1/a/supergraph", &key_1);
    let b = Key::new("/artifacts/v1/b/supergraph", &key_1);
    let other = Key::new("/artifacts/v1/a/supergraph", &CdnKey::new("key-2"));

    assert!(store.load(&a).await.is_none(), "empty store is a miss");

    store.put(&a, &record("\"v1\"", "sdl v1")).await;
    store.put(&a, &record("\"v2\"", "sdl v2")).await;
    assert_eq!(store.load(&a).await, Some(record("\"v2\"", "sdl v2")));
    assert!(
        store.load(&other).await.is_none(),
        "keys don't share records"
    );

    // the sweep keeps what was written or read after the cutoff, and drops the rest
    store.put(&b, &record("\"b1\"", "sdl b")).await;
    store.put(&other, &record("\"o1\"", "sdl o")).await;
    tokio::time::sleep(Duration::from_millis(1_100)).await;
    let cutoff = now();
    tokio::time::sleep(Duration::from_millis(1_100)).await;
    assert!(store.touch(&a).await, "a touch finds the record");
    store.sweep(cutoff).await;
    assert!(
        store.load(&a).await.is_some(),
        "read since the cutoff survives"
    );
    assert!(store.load(&b).await.is_none(), "unused is swept");
    assert!(
        !store.touch(&b).await,
        "a touch says when the record is gone"
    );
    assert!(store.load(&other).await.is_none(), "unused is swept");

    // a revoked key loses everything; other keys keep theirs
    store.put(&b, &record("\"b1\"", "sdl b")).await;
    store.put(&other, &record("\"o1\"", "sdl o")).await;
    store.delete_cred(&a.cred).await;
    assert!(store.load(&a).await.is_none());
    assert!(store.load(&b).await.is_none());
    assert!(store.load(&other).await.is_some(), "other keys untouched");

    store.delete(&other).await;
    assert!(store.load(&other).await.is_none());
}

/// The store never goes back to an older version.
async fn check_order(first: &Store, second: &Store) {
    let key = Key::new("/artifacts/v1/order/supergraph", &CdnKey::new("key-order"));
    first.put(&key, &version(3)).await;
    second.put(&key, &version(2)).await;
    assert_eq!(
        first.load(&key).await,
        Some(version(3)),
        "older doesn't replace newer"
    );
    second.put(&key, &version(4)).await;
    assert_eq!(
        first.load(&key).await,
        Some(version(4)),
        "newer replaces older"
    );

    // same second: no telling which is newer, so the later write wins
    let same_second = Record {
        etag: ETag::new("\"v4b\""),
        ..version(4)
    };
    first.put(&key, &same_second).await;
    assert_eq!(second.load(&key).await, Some(same_second));

    // two replicas writing versions 5..=40 at once, in scrambled order
    let writes = (5..=40u64).map(|v| {
        let store = if v % 2 == 0 { first } else { second };
        let v = (v * 7) % 36 + 5;
        let key = key.clone();
        async move { store.put(&key, &version(v)).await }
    });
    futures::future::join_all(writes).await;
    assert_eq!(
        first.load(&key).await,
        Some(version(40)),
        "newest survives a race"
    );
}

#[tokio::test]
async fn local_directory() {
    let dir = tempfile::tempdir().unwrap();
    let store = Store::local(dir.path()).unwrap();
    check(&store).await;
    // one volume per replica: one process writes
    check_order(&store, &store).await;
}

#[tokio::test]
async fn s3() {
    use s3s::auth::SimpleAuth;
    use s3s::service::S3ServiceBuilder;
    let root = tempfile::tempdir().unwrap();
    std::fs::create_dir_all(root.path().join("bucket")).unwrap();
    let mut service = S3ServiceBuilder::new(s3s_fs::FileSystem::new(root.path()).unwrap());
    service.set_auth(SimpleAuth::from_single("test-access", "test-secret"));
    let service = service.build();
    let listener = tokio::net::TcpListener::bind("127.0.0.1:0").await.unwrap();
    let url = format!("http://{}", listener.local_addr().unwrap());
    // The test server checks If-Match and then writes, as two steps. S3 does both
    // as one, so let the test server handle one request at a time, like S3 would.
    // Our own read and write stay separate requests, so a race between them is
    // still possible and only the conditional write can stop it.
    static ONE_AT_A_TIME: tokio::sync::Mutex<()> = tokio::sync::Mutex::const_new(());
    tokio::spawn(async move {
        let app = axum::Router::new()
            .fallback_service(axum::error_handling::HandleError::new(
                service,
                |_: s3s::HttpError| async { axum::http::StatusCode::INTERNAL_SERVER_ERROR },
            ))
            .layer(axum::middleware::from_fn(
                |req: axum::extract::Request, next: axum::middleware::Next| async move {
                    let _one = ONE_AT_A_TIME.lock().await;
                    next.run(req).await
                },
            ));
        axum::serve(listener, app).await
    });
    let connect = |prefix: &str| {
        let s3 = AmazonS3Builder::new()
            .with_endpoint(&url)
            .with_allow_http(true)
            .with_region("us-east-1")
            .with_bucket_name("bucket")
            .with_access_key_id("test-access")
            .with_secret_access_key("test-secret")
            .build()
            .unwrap();
        Store::s3(s3, prefix)
    };
    check(&connect("proxy/")).await;
    // without the trailing slash the sweep still finds the records
    check(&connect("other")).await;
    // two replicas sharing the bucket: only the conditional write keeps them in order
    check_order(&connect("proxy/"), &connect("proxy/")).await;
}
