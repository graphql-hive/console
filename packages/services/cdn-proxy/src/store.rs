//! The persistent tier, on `object_store`: a local directory (which can be a
//! mounted Kubernetes PersistentVolume) or S3, with the same code for both.
//!
//! Per key there are two objects:
//! - `<prefix><cred>/<sha256(path)>`: the record, a one-line JSON header (format
//!   version, the CDN's ETag) and then the body
//! - the same name plus `.used`: an empty marker, rewritten when the record is
//!   read. Its modified time, which the store sets itself, says when the record
//!   was last read. So replicas marking it at the same time can't lose an
//!   update, and marking can never put an older body back.
//!
//! A record is never replaced by an older version (by the CDN's publish date):
//! on S3 the write is conditional on what was read, so replicas writing at the
//! same moment can't put an older copy back.
//!
//! Nothing expires on its own: no TTLs, no lifecycle rules. The core decides what
//! goes, and never during a CDN outage. Failures are swallowed: a failed read is
//! a miss, a failed write leaves the old record, and the core copes with both.

use std::borrow::Cow;
use std::collections::BTreeMap;
use std::sync::Arc;
use std::time::Duration;

use bytes::Bytes;
use futures::TryStreamExt;
use object_store::aws::AmazonS3;
use object_store::local::LocalFileSystem;
use object_store::path::Path as ObjectPath;
use object_store::{
    Error as StoreError, GetOptions, GetRange, ObjectStore, ObjectStoreExt, PutMode, PutPayload,
    UpdateVersion,
};
use sha2::{Digest, Sha256};
use tokio::sync::Mutex;
use tokio::time::timeout;

use crate::core::{Cred, ETag, Key, Record, Time};

pub struct Store {
    objects: Arc<dyn ObjectStore>,
    prefix: String,
    /// One record write or delete at a time from this process. The local backend
    /// can't make a write conditional, so this is what keeps its read-then-write
    /// safe, and a delete can't land in the middle of one.
    writes: Mutex<()>,
}

const FORMAT: u32 = 1;
/// Enough to hold a record's header; a write only needs to see the stored date.
const HEADER_BYTES: u64 = 4096;
/// How long one store request may take, plus a second per MiB it carries.
const STEP: Duration = Duration::from_secs(2);

fn step_timeout(bytes: usize) -> Duration {
    STEP + Duration::from_secs((bytes / (1024 * 1024)) as u64)
}
const USED: &str = ".used";

#[derive(serde::Serialize, serde::Deserialize)]
struct Header<'a> {
    v: u32,
    #[serde(borrow)]
    etag: Cow<'a, str>,
    /// Milliseconds since the Unix epoch. Absent in records written before it existed.
    #[serde(default)]
    published: Option<u64>,
}

impl Store {
    /// Records under `dir`, created if missing.
    pub fn local(dir: &std::path::Path) -> std::io::Result<Store> {
        std::fs::create_dir_all(dir)?;
        let fs = LocalFileSystem::new_with_prefix(dir)
            .map_err(std::io::Error::other)?
            .with_automatic_cleanup(true);
        Ok(Store::new(Arc::new(fs), ""))
    }

    /// Records in a bucket, under `prefix` (e.g. `hive-cdn-proxy/`).
    pub fn s3(s3: AmazonS3, prefix: impl Into<String>) -> Store {
        Store::new(Arc::new(s3), prefix)
    }

    /// Records in any object store, under `prefix`.
    pub fn new(objects: Arc<dyn ObjectStore>, prefix: impl Into<String>) -> Store {
        // records live under `<prefix><cred>/`, and a sweep lists `<prefix>` as a folder
        let mut prefix = prefix.into();
        if !prefix.is_empty() && !prefix.ends_with('/') {
            prefix.push('/');
        }
        Store {
            objects,
            prefix,
            writes: Mutex::new(()),
        }
    }

    /// `<cred>/<sha256(path)>`: no request path ever becomes an object name.
    fn record(&self, key: &Key) -> ObjectPath {
        let path: String = Sha256::digest(key.path.as_bytes())
            .iter()
            .map(|b| format!("{b:02x}"))
            .collect();
        ObjectPath::from(format!("{}{}/{path}", self.prefix, key.cred.as_str()))
    }

    fn marker(&self, key: &Key) -> ObjectPath {
        ObjectPath::from(format!("{}{USED}", self.record(key)))
    }

    pub async fn load(&self, key: &Key) -> Option<Record> {
        let found = self.objects.get(&self.record(key)).await.ok()?;
        decode(found.bytes().await.ok()?)
    }

    /// Writes the record unless the store holds a newer one, and marks it as read.
    /// False when the store may not hold it. Each request is timed on its own;
    /// waiting for the previous write isn't.
    pub async fn put(&self, key: &Key, record: &Record) -> bool {
        let Some(data) = encode(record) else {
            return false;
        };
        let path = self.record(key);
        let _one_at_a_time = self.writes.lock().await;
        loop {
            let mode = match timeout(STEP, self.stored_header(&path)).await {
                Ok(Err(StoreError::NotFound { .. })) => PutMode::Create,
                // can't see what's there, so don't risk replacing something newer
                Err(_) | Ok(Err(_)) => return false,
                Ok(Ok((seen, stored))) => {
                    if stored.is_some_and(|stored| !record.may_replace(&stored)) {
                        break;
                    }
                    PutMode::Update(seen)
                }
            };
            let write = self.write(&path, data.clone(), mode);
            let Ok(written) = timeout(step_timeout(data.len()), write).await else {
                return false;
            };
            match written {
                Ok(()) => break,
                // another replica wrote in between: look again
                Err(StoreError::Precondition { .. } | StoreError::AlreadyExists { .. }) => {}
                Err(_) => return false,
            }
        }
        // A record gone right after our write was most likely deleted on purpose
        // (a revocation, a 404): the write itself is what's reported.
        self.touch(key).await;
        true
    }

    /// The stored record's version and header, without downloading its body.
    async fn stored_header(
        &self,
        path: &ObjectPath,
    ) -> object_store::Result<(UpdateVersion, Option<Record>)> {
        let first_bytes = GetOptions {
            range: Some(GetRange::Bounded(0..HEADER_BYTES)),
            ..GetOptions::default()
        };
        let found = self.objects.get_opts(path, first_bytes).await?;
        let seen = UpdateVersion {
            e_tag: found.meta.e_tag.clone(),
            version: found.meta.version.clone(),
        };
        // the body in it is cut short; only the date is used
        Ok((seen, decode(found.bytes().await?)))
    }

    /// A single PUT is atomic: readers see the old object or the new one.
    async fn write(
        &self,
        path: &ObjectPath,
        data: Bytes,
        mode: PutMode,
    ) -> object_store::Result<()> {
        let conditional = self
            .objects
            .put_opts(path, data.clone().into(), mode.into())
            .await;
        match conditional {
            // the local backend only does create-if-missing; `writes` covers this process
            // ponytail: a volume shared by several replicas can still race here; use S3 for shared storage.
            Err(StoreError::NotImplemented { .. }) => {
                self.objects.put(path, data.into()).await.map(drop)
            }
            other => other.map(drop),
        }
    }

    /// Marks the record as read. False when that failed or the record is gone
    /// (a sweep may have taken it after a touch failed).
    pub async fn touch(&self, key: &Key) -> bool {
        let marker = self.marker(key);
        let marked = timeout(STEP, self.objects.put(&marker, PutPayload::new())).await;
        if !matches!(marked, Ok(Ok(_))) {
            return false;
        }
        matches!(
            timeout(STEP, self.objects.head(&self.record(key))).await,
            Ok(Ok(_))
        )
    }

    pub async fn delete(&self, key: &Key) {
        let _one_at_a_time = self.writes.lock().await;
        let _ = self.objects.delete(&self.record(key)).await;
        let _ = self.objects.delete(&self.marker(key)).await;
    }

    /// Everything stored under a revoked key.
    pub async fn delete_cred(&self, cred: &Cred) {
        let _one_at_a_time = self.writes.lock().await;
        let dir = ObjectPath::from(format!("{}{}", self.prefix, cred.as_str()));
        let Ok(found) = self.objects.list(Some(&dir)).try_collect::<Vec<_>>().await else {
            return;
        };
        for meta in found {
            let _ = self.objects.delete(&meta.location).await;
        }
    }

    /// Deletes records not written or marked as read since `unused_before`. Only
    /// ever called while the CDN is answering, so whatever goes can be fetched again.
    pub async fn sweep(&self, unused_before: Time) {
        let root = ObjectPath::from(self.prefix.trim_end_matches('/'));
        let root = (!self.prefix.is_empty()).then_some(&root);
        let Ok(found) = self.objects.list(root).try_collect::<Vec<_>>().await else {
            return;
        };
        // the last write of either object, per record, in name order so a sweep is a repro
        let mut last_used: BTreeMap<&str, i64> = BTreeMap::new();
        for meta in &found {
            let name = meta.location.as_ref();
            let record = name.strip_suffix(USED).unwrap_or(name);
            let at = meta.last_modified.timestamp_millis();
            let latest = last_used.entry(record).or_insert(at);
            *latest = (*latest).max(at);
        }
        let cutoff = unused_before.as_millis() as i64;
        for (record, _) in last_used.into_iter().filter(|(_, at)| *at < cutoff) {
            let _ = self.objects.delete(&ObjectPath::from(record)).await;
            let _ = self
                .objects
                .delete(&ObjectPath::from(format!("{record}{USED}")))
                .await;
        }
    }
}

fn encode(record: &Record) -> Option<Bytes> {
    let header = Header {
        v: FORMAT,
        etag: Cow::Borrowed(record.etag.as_str()),
        published: record.published.map(Time::as_millis),
    };
    let mut data = serde_json::to_vec(&header).ok()?;
    data.push(b'\n');
    data.extend_from_slice(&record.body);
    Some(data.into())
}

/// A format we don't know reads as a miss, not an error.
fn decode(data: Bytes) -> Option<Record> {
    let split = data.iter().position(|b| *b == b'\n')?;
    let header: Header = serde_json::from_slice(&data[..split]).ok()?;
    if header.v != FORMAT {
        return None;
    }
    Some(Record {
        etag: ETag::new(header.etag),
        body: data.slice(split + 1..),
        published: header.published.map(Time::from_millis),
    })
}
