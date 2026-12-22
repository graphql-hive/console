//! The proxy's decisions, with no I/O and no clock of its own.
//!
//! The HTTP shell (and the simulation in `tests/`) feeds it inputs with the
//! current time and carries out the actions it hands back. Keeping it pure is
//! what lets the simulation replay thousands of seeded runs deterministically.
//!
//! Scope for now: supergraph-like artifacts, which change over time and are
//! revalidated by ETag. Persisted documents come later.

use std::collections::{HashMap, VecDeque};
use std::fmt;
use std::ops::Add;
use std::time::Duration;

use bytes::Bytes;
use sha2::{Digest, Sha256};

/// A moment, in milliseconds from some fixed start: the Unix epoch in the
/// shell (moving with a monotonic clock), zero in the simulation.
#[derive(Clone, Copy, Debug, Default, PartialEq, Eq, PartialOrd, Ord, Hash)]
pub struct Time(u64);

impl Time {
    pub const fn from_millis(ms: u64) -> Time {
        Time(ms)
    }

    pub const fn as_millis(self) -> u64 {
        self.0
    }

    /// How long ago `earlier` was; zero if it's not in the past.
    pub fn since(self, earlier: Time) -> Duration {
        Duration::from_millis(self.0.saturating_sub(earlier.0))
    }

    /// `d` before this moment, or the start if that's earlier.
    pub fn minus(self, d: Duration) -> Time {
        Time(self.0.saturating_sub(d.as_millis() as u64))
    }
}

impl Add<Duration> for Time {
    type Output = Time;

    fn add(self, d: Duration) -> Time {
        Time(self.0 + d.as_millis() as u64)
    }
}

/// A router request, as the shell numbers them.
#[derive(Clone, Copy, Debug, PartialEq, Eq, Hash)]
pub struct ReqId(pub u64);

/// One CDN request. Only the core makes these; the shell hands them back.
#[derive(Clone, Copy, Debug, PartialEq, Eq, Hash)]
pub struct FetchId(u64);

/// An ETag exactly as the CDN sent it, quotes included.
#[derive(Clone, Debug, PartialEq, Eq, Hash)]
pub struct ETag(String);

impl ETag {
    pub fn new(etag: impl Into<String>) -> ETag {
        ETag(etag.into())
    }

    pub fn as_str(&self) -> &str {
        &self.0
    }
}

/// The secret a router sends in `X-Hive-CDN-Key`. Never printed.
#[derive(Clone, PartialEq, Eq, Hash)]
pub struct CdnKey(String);

impl CdnKey {
    pub fn new(key: impl Into<String>) -> CdnKey {
        CdnKey(key.into())
    }

    pub fn as_str(&self) -> &str {
        &self.0
    }

    /// SHA-256 of the key, hex. Has to be a real hash: with a weak one, a crafted
    /// key could collide with someone else's and read their data.
    pub fn cred(&self) -> Cred {
        let digest = Sha256::digest(self.0.as_bytes());
        Cred(digest.iter().map(|b| format!("{b:02x}")).collect())
    }
}

impl fmt::Debug for CdnKey {
    fn fmt(&self, f: &mut fmt::Formatter<'_>) -> fmt::Result {
        f.write_str("CdnKey(..)")
    }
}

/// What a CDN key is known by everywhere it's kept: memory, store, logs.
#[derive(Clone, Debug, PartialEq, Eq, Hash, PartialOrd, Ord)]
pub struct Cred(String);

impl Cred {
    pub fn as_str(&self) -> &str {
        &self.0
    }
}

/// What we cache by: the path plus the key's hash, so one key's data never
/// reaches a request carrying another key.
#[derive(Clone, Debug, PartialEq, Eq, Hash, PartialOrd, Ord)]
pub struct Key {
    pub path: String,
    pub cred: Cred,
}

impl Key {
    pub fn new(path: &str, cdn_key: &CdnKey) -> Key {
        Key {
            path: path.to_string(),
            cred: cdn_key.cred(),
        }
    }
}

#[derive(Clone, Debug)]
pub struct Config {
    /// After this long the copy is revalidated with the CDN on the next read. Also
    /// the most replicas can disagree while the CDN works: lower means replicas
    /// pick up a publish sooner, at one CDN request per key per replica per window.
    pub fresh: Duration,
    /// A copy nobody read for this long is dropped from memory.
    pub idle: Duration,
    /// How many previous ETags we remember per key, to tell "router is behind" from "router is ahead".
    pub history: usize,
    /// Memory cap for bodies. The least recently read copies go first.
    pub max_bytes: usize,
    /// At most one "still in use" write to the store per key per this long.
    pub store_touch_every: Duration,
    /// Store records nobody read for this long are swept.
    pub store_idle: Duration,
    /// How often to sweep the store.
    pub sweep_every: Duration,
    /// Sweep only if the CDN answered within this window, so an outage never deletes anything.
    pub sweep_only_if_cdn_answered_within: Duration,
    /// After a failed CDN request, wait this long before the next one for that key, doubling up to `retry_max`.
    pub retry_min: Duration,
    pub retry_max: Duration,
    /// How many revoked keys to remember. Past that, the oldest is forgotten. Its
    /// stored copies were deleted when it was revoked; only if that delete failed
    /// could one come back, and then only while the CDN is down.
    pub max_revoked: usize,
}

impl Default for Config {
    fn default() -> Self {
        const DAY: Duration = Duration::from_secs(86_400);
        Config {
            fresh: Duration::from_secs(10),
            idle: Duration::from_secs(3_600),
            history: 16,
            max_bytes: 256 * 1024 * 1024,
            store_touch_every: DAY,
            store_idle: 30 * DAY,
            sweep_every: DAY,
            sweep_only_if_cdn_answered_within: Duration::from_secs(600),
            retry_min: Duration::from_secs(1),
            retry_max: Duration::from_secs(30),
            max_revoked: 10_000,
        }
    }
}

#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub enum Persistence {
    MemoryOnly,
    Store,
}

/// One version of an artifact: what the CDN sent, what we serve and what a
/// store keeps. Freshness never comes from here: a stored record is always
/// checked with the CDN before it's trusted as current.
#[derive(Clone, Debug, PartialEq, Eq)]
pub struct Record {
    pub etag: ETag,
    pub body: Bytes,
    /// The CDN's `Last-Modified`: when this version was published, to the second.
    pub published: Option<Time>,
}

impl Record {
    /// Whether this may overwrite `stored` in the store. Only an older publish
    /// date says no. Without dates, or within the same second, there's no
    /// telling, so the write goes ahead: a stored copy is checked with the CDN
    /// before it's served anyway.
    pub fn may_replace(&self, stored: &Record) -> bool {
        match (self.published, stored.published) {
            (Some(new), Some(old)) => new >= old,
            _ => true,
        }
    }
}

#[derive(Clone, Debug, PartialEq, Eq)]
pub enum Upstream {
    Ok(Record),
    NotModified,
    NotFound,
    Unauthorized,
    /// 5xx, timeout, connection error. Never deletes anything.
    Failed,
}

#[derive(Clone, Debug, PartialEq, Eq)]
pub enum Reply {
    Ok(Record),
    NotModified,
    NotFound,
    Unauthorized,
    /// We have nothing and the CDN didn't answer. The router moves on to its next endpoint.
    Unavailable,
}

#[derive(Clone, Debug)]
pub enum Input {
    Request {
        id: ReqId,
        path: String,
        cdn_key: CdnKey,
        if_none_match: Option<ETag>,
    },
    Upstream {
        key: Key,
        fetch: FetchId,
        result: Upstream,
    },
    /// `None` covers both "no record" and "store failed": either way we go to the CDN.
    StoreLoaded {
        key: Key,
        record: Option<Record>,
    },
    /// A `StorePut` that didn't make it. The version is written again after
    /// `fresh`, whether the CDN answers or not.
    StoreFailed {
        key: Key,
    },
    /// A `StoreTouch` that failed or found the record gone. It may have been
    /// deleted on purpose (a revocation, a 404), so it's written again only once
    /// the CDN confirms the version.
    StoreMissing {
        key: Key,
    },
    Tick,
}

#[derive(Clone, Debug, PartialEq, Eq)]
pub enum Action {
    Reply {
        id: ReqId,
        reply: Reply,
    },
    Fetch {
        key: Key,
        fetch: FetchId,
        cdn_key: CdnKey,
        etag: Option<ETag>,
    },
    StoreLoad {
        key: Key,
    },
    /// Also counts as a read, like `StoreTouch`.
    StorePut {
        key: Key,
        record: Record,
    },
    /// Mark the record as still in use, so the sweep keeps it.
    StoreTouch {
        key: Key,
    },
    StoreDelete {
        key: Key,
    },
    /// Everything stored under this credential (the key was revoked).
    StoreDeleteCred {
        cred: Cred,
    },
    /// Delete records not marked in use since this moment.
    StoreSweep {
        unused_before: Time,
    },
}

/// Where a copy in memory came from.
#[derive(Clone, Copy)]
enum Validity {
    /// The CDN vouched for it at this moment.
    Confirmed(Time),
    /// Read from the store; the CDN hasn't vouched for it yet.
    FromStore,
}

struct Entry {
    version: Record,
    /// The key to refresh it with in the background.
    cdn_key: CdnKey,
    validity: Validity,
    used_at: Time,
    touched_at: Time,
    /// Older ETags, oldest first.
    history: VecDeque<ETag>,
    /// When a write of `version` to the store was reported failed. Cleared when
    /// the write goes out again, so one write at a time.
    unsaved: Option<Time>,
    /// A touch found the record gone (see `Input::StoreMissing`).
    missing: bool,
}

impl Entry {
    fn is_fresh(&self, now: Time, fresh: Duration) -> bool {
        match self.validity {
            Validity::Confirmed(at) => now.since(at) < fresh,
            Validity::FromStore => false,
        }
    }
}

struct Waiter {
    id: ReqId,
    if_none_match: Option<ETag>,
}

struct Flight {
    cdn_key: CdnKey,
    waiters: Vec<Waiter>,
    stage: Stage,
}

enum Stage {
    LoadingStore,
    /// `late` came in after the request went out, so the CDN's answer may be
    /// older than a version they hold.
    Fetching {
        fetch: FetchId,
        /// When the request went out: the CDN's answer is what it held then.
        sent: Time,
        late: Vec<Waiter>,
    },
}

impl Flight {
    fn join(&mut self, waiter: Waiter) {
        match &mut self.stage {
            Stage::LoadingStore => self.waiters.push(waiter),
            Stage::Fetching { late, .. } => late.push(waiter),
        }
    }
}

/// After a failed CDN request for a key.
struct Backoff {
    until: Time,
    step: Duration,
}

/// How the router's copy relates to ours.
#[derive(PartialEq, Eq)]
enum Holds {
    Current,
    /// An older version, or nothing.
    Older,
    /// A version we haven't seen: newer (from another replica) or too old for our history.
    Unknown,
}

/// What the CDN's latest answer lets us say.
#[derive(Clone, Copy, PartialEq, Eq)]
enum Verdict {
    /// The CDN just told us what's current.
    Confirmed,
    /// No word from the CDN (or a word we can't trust).
    Unconfirmed,
    NotFound,
    Unauthorized,
}

impl Verdict {
    /// The reply when there's no copy at all.
    fn without_copy(self) -> Reply {
        match self {
            Verdict::NotFound => Reply::NotFound,
            Verdict::Unauthorized => Reply::Unauthorized,
            Verdict::Confirmed | Verdict::Unconfirmed => Reply::Unavailable,
        }
    }
}

pub struct Proxy {
    cfg: Config,
    persistence: Persistence,
    entries: HashMap<Key, Entry>,
    flights: HashMap<Key, Flight>,
    next_fetch: u64,
    bytes: usize,
    last_cdn_answer: Option<Time>,
    last_sweep: Time,
    backoff: HashMap<Key, Backoff>,
    /// Credentials the CDN rejected, and when. A stored copy is never served to them.
    revoked: HashMap<Cred, Time>,
}

impl Proxy {
    pub fn new(cfg: Config, persistence: Persistence) -> Proxy {
        Proxy {
            cfg,
            persistence,
            entries: HashMap::new(),
            flights: HashMap::new(),
            next_fetch: 1,
            bytes: 0,
            last_cdn_answer: None,
            last_sweep: Time::default(),
            backoff: HashMap::new(),
            revoked: HashMap::new(),
        }
    }

    /// The ETag of the copy in memory, if any.
    pub fn cached_etag(&self, key: &Key) -> Option<&ETag> {
        self.entries.get(key).map(|e| &e.version.etag)
    }

    pub fn handle(&mut self, now: Time, input: Input) -> Vec<Action> {
        let mut out = Vec::new();
        match input {
            Input::Request {
                id,
                path,
                cdn_key,
                if_none_match,
            } => {
                let waiter = Waiter { id, if_none_match };
                self.on_request(now, Key::new(&path, &cdn_key), cdn_key, waiter, &mut out);
            }
            Input::Upstream { key, fetch, result } => {
                self.on_upstream(now, key, fetch, result, &mut out)
            }
            Input::StoreLoaded { key, record } => self.on_store_loaded(now, key, record, &mut out),
            Input::StoreFailed { key } => {
                if let Some(entry) = self.entries.get_mut(&key) {
                    entry.unsaved = Some(now);
                }
            }
            Input::StoreMissing { key } => {
                if let Some(entry) = self.entries.get_mut(&key) {
                    entry.missing = true;
                }
            }
            Input::Tick => self.on_tick(now, &mut out),
        }
        out
    }

    fn on_request(
        &mut self,
        now: Time,
        key: Key,
        cdn_key: CdnKey,
        waiter: Waiter,
        out: &mut Vec<Action>,
    ) {
        self.mark_used(&key, now, out);
        let inm = waiter.if_none_match.as_ref();

        // A copy the CDN confirmed is answered at once, fresh or not: the sync in
        // `on_tick` keeps it within `fresh` of the CDN, so a poll doesn't wait on
        // the CDN. Two exceptions wait for it, unless the CDN is failing: a copy
        // read from the store, which can be old, and a router holding a version we
        // can't place (newer, from another replica, or older than our history).
        if let Some(entry) = self.entries.get(&key) {
            let confirmed = matches!(entry.validity, Validity::Confirmed(_));
            let placed = holds(entry, inm) != Holds::Unknown;
            if (confirmed && placed) || self.backing_off(&key, now) {
                let answer = answer(Some(entry), inm, Verdict::Unconfirmed);
                out.push(reply(waiter.id, answer));
                return;
            }
        }
        if let Some(flight) = self.flights.get_mut(&key) {
            flight.join(waiter);
            return;
        }
        if let Some(entry) = self.entries.get(&key) {
            let etag = Some(entry.version.etag.clone());
            let cdn_key = entry.cdn_key.clone();
            self.fetch(now, key, cdn_key, etag, vec![waiter], out);
            return;
        }
        // Nothing in memory: the CDN is asked and the router waits. A stored copy
        // is read first, and served only if the CDN can't be reached.
        if self.persistence == Persistence::Store {
            out.push(Action::StoreLoad { key: key.clone() });
            let flight = Flight {
                cdn_key,
                waiters: vec![waiter],
                stage: Stage::LoadingStore,
            };
            self.flights.insert(key, flight);
            return;
        }
        if self.backing_off(&key, now) {
            out.push(reply(waiter.id, Verdict::Unconfirmed.without_copy()));
            return;
        }
        self.fetch(now, key, cdn_key, None, vec![waiter], out);
    }

    fn on_store_loaded(
        &mut self,
        now: Time,
        key: Key,
        record: Option<Record>,
        out: &mut Vec<Action>,
    ) {
        let loading = self
            .flights
            .get(&key)
            .is_some_and(|f| matches!(f.stage, Stage::LoadingStore));
        if !loading {
            return;
        }
        let Some(flight) = self.flights.remove(&key) else {
            return;
        };
        // A copy written before the key was revoked may still be in the store.
        let usable = !self.revoked.contains_key(&key.cred) && !self.entries.contains_key(&key);
        if let Some(record) = record.filter(|_| usable) {
            let cdn_key = flight.cdn_key.clone();
            self.insert(now, key.clone(), cdn_key, record, Validity::FromStore);
            out.push(Action::StoreTouch { key: key.clone() });
        }
        // A stored copy may be old (a write that failed, another replica's slower
        // one), so it's checked with the CDN like any stale copy. While the CDN is
        // already failing, it's served as is.
        let entry = self.entries.get(&key);
        if self.backing_off(&key, now) {
            for w in flight.waiters {
                out.push(reply(
                    w.id,
                    answer(entry, w.if_none_match.as_ref(), Verdict::Unconfirmed),
                ));
            }
            return;
        }
        let etag = entry.map(|e| e.version.etag.clone());
        self.fetch(now, key, flight.cdn_key, etag, flight.waiters, out);
    }

    fn on_upstream(
        &mut self,
        now: Time,
        key: Key,
        fetch: FetchId,
        result: Upstream,
        out: &mut Vec<Action>,
    ) {
        let ours = self
            .flights
            .get(&key)
            .is_some_and(|f| matches!(f.stage, Stage::Fetching { fetch: f2, .. } if f2 == fetch));
        if !ours {
            return;
        }
        let Some(Flight {
            cdn_key,
            mut waiters,
            stage: Stage::Fetching { late, sent, .. },
        }) = self.flights.remove(&key)
        else {
            return;
        };
        self.note_cdn(now, &key, &result);
        let verdict = self.apply(sent, &key, &cdn_key, result, out);

        // The CDN failed and we have nothing: another replica may have written a copy
        // to the store since we looked, so look once more before giving up.
        let nothing = verdict == Verdict::Unconfirmed && !self.entries.contains_key(&key);
        if nothing && self.persistence == Persistence::Store {
            waiters.extend(late);
            if waiters.is_empty() {
                return;
            }
            out.push(Action::StoreLoad { key: key.clone() });
            let flight = Flight {
                cdn_key,
                waiters,
                stage: Stage::LoadingStore,
            };
            self.flights.insert(key, flight);
            return;
        }

        let entry = self.entries.get(&key);
        for w in waiters {
            out.push(reply(
                w.id,
                answer(entry, w.if_none_match.as_ref(), verdict),
            ));
        }
        // The CDN may have answered before a late router got its version elsewhere:
        // ask again for those.
        let (again, answerable): (Vec<_>, Vec<_>) = late.into_iter().partition(|w| {
            verdict == Verdict::Confirmed
                && entry.is_some_and(|e| holds(e, w.if_none_match.as_ref()) == Holds::Unknown)
        });
        for w in answerable {
            out.push(reply(
                w.id,
                answer(entry, w.if_none_match.as_ref(), verdict),
            ));
        }
        if again.is_empty() {
            return;
        }
        let etag = entry.map(|e| e.version.etag.clone());
        self.fetch(now, key, cdn_key, etag, again, out);
    }

    /// Backoff, revocations and the "CDN is answering" clock.
    fn note_cdn(&mut self, now: Time, key: &Key, result: &Upstream) {
        if matches!(result, Upstream::Failed) {
            let step = self
                .backoff
                .get(key)
                .map_or(self.cfg.retry_min, |b| (b.step * 2).min(self.cfg.retry_max));
            let until = now + step;
            self.backoff.insert(key.clone(), Backoff { until, step });
            return;
        }
        self.backoff.remove(key);
        self.last_cdn_answer = Some(now);
        match result {
            Upstream::Unauthorized => {
                self.revoked.insert(key.cred.clone(), now);
                // ponytail: linear scan once full, fine at 10k; keep an ordered queue if it shows up
                if self.revoked.len() > self.cfg.max_revoked {
                    let oldest = self.revoked.iter().min_by_key(|(cred, at)| (**at, *cred));
                    if let Some(oldest) = oldest.map(|(cred, _)| cred.clone()) {
                        self.revoked.remove(&oldest);
                    }
                }
            }
            Upstream::Ok(_) | Upstream::NotModified => {
                self.revoked.remove(&key.cred);
            }
            Upstream::NotFound | Upstream::Failed => {}
        }
    }

    /// Updates memory (and the store) with the CDN's answer.
    fn apply(
        &mut self,
        sent: Time,
        key: &Key,
        cdn_key: &CdnKey,
        result: Upstream,
        out: &mut Vec<Action>,
    ) -> Verdict {
        match result {
            Upstream::Failed => Verdict::Unconfirmed,
            Upstream::Ok(version) => self.apply_version(sent, key, cdn_key, version, out),
            Upstream::NotModified => self.confirm(sent, key, out),
            Upstream::NotFound => {
                self.evict(|k, _| k == key);
                if self.persistence == Persistence::Store {
                    out.push(Action::StoreDelete { key: key.clone() });
                }
                Verdict::NotFound
            }
            Upstream::Unauthorized => {
                self.evict(|k, _| k.cred == key.cred);
                if self.persistence == Persistence::Store {
                    out.push(Action::StoreDeleteCred {
                        cred: key.cred.clone(),
                    });
                }
                Verdict::Unauthorized
            }
        }
    }

    fn apply_version(
        &mut self,
        sent: Time,
        key: &Key,
        cdn_key: &CdnKey,
        version: Record,
        out: &mut Vec<Action>,
    ) -> Verdict {
        let Some(entry) = self.entries.get_mut(key) else {
            self.put(key, &version, out);
            let validity = Validity::Confirmed(sent);
            self.insert(sent, key.clone(), cdn_key.clone(), version, validity);
            return Verdict::Confirmed;
        };
        // An edge answered with a version we already moved past: ignore it, unless
        // it was published again after ours (a rollback to an earlier schema).
        if entry.history.contains(&version.etag) && !republished(&version, &entry.version) {
            return Verdict::Unconfirmed;
        }
        // Same for one we don't remember (a restart, or it fell out of history)
        // but that's dated before ours.
        if republished(&entry.version, &version) {
            return Verdict::Unconfirmed;
        }
        entry.history.retain(|etag| *etag != version.etag);
        if entry.version.etag == version.etag {
            return self.confirm(sent, key, out);
        }
        entry.validity = Validity::Confirmed(sent);
        entry.unsaved = None;
        entry.missing = false;
        self.bytes = self.bytes - entry.version.body.len() + version.body.len();
        let old = std::mem::replace(&mut entry.version, version);
        entry.history.push_back(old.etag);
        while entry.history.len() > self.cfg.history {
            entry.history.pop_front();
        }
        let version = entry.version.clone();
        self.put(key, &version, out);
        Verdict::Confirmed
    }

    /// The CDN still serves ours. A record the store lost goes back.
    fn confirm(&mut self, sent: Time, key: &Key, out: &mut Vec<Action>) -> Verdict {
        let Some(entry) = self.entries.get_mut(key) else {
            return Verdict::Unconfirmed;
        };
        entry.validity = Validity::Confirmed(sent);
        if !std::mem::take(&mut entry.missing) {
            return Verdict::Confirmed;
        }
        let version = entry.version.clone();
        self.put(key, &version, out);
        Verdict::Confirmed
    }

    fn on_tick(&mut self, now: Time, out: &mut Vec<Action>) {
        let (idle, flights) = (self.cfg.idle, std::mem::take(&mut self.flights));
        self.evict(|k, e| now.since(e.used_at) >= idle && !flights.contains_key(k));
        // ponytail: linear scan per eviction, fine for dozens of supergraphs; use an LRU list if it ever holds thousands.
        while self.bytes > self.cfg.max_bytes {
            let oldest = self
                .entries
                .iter()
                .filter(|(k, _)| !flights.contains_key(*k))
                .min_by_key(|(k, e)| (e.used_at, *k))
                .map(|(k, _)| k.clone());
            let Some(oldest) = oldest else {
                break;
            };
            self.evict(|k, _| *k == oldest);
        }
        self.flights = flights;
        // A key that stopped failing a while ago needs no backoff state.
        let retry_max = self.cfg.retry_max;
        self.backoff.retain(|_, b| now.since(b.until) < retry_max);

        // The sync: every copy in memory is checked with the CDN once it's no
        // longer fresh, whether or not a router is asking right now. Copies leave
        // memory after `idle` without reads, so only keys in use are synced.
        let fresh = self.cfg.fresh;
        let mut stale: Vec<Key> = self
            .entries
            .iter()
            .filter(|(_, e)| !e.is_fresh(now, fresh))
            .map(|(k, _)| k.clone())
            .collect();
        // a fixed order, so the same inputs always make the same requests
        stale.sort_unstable();
        for key in stale {
            self.refresh(now, &key, out);
        }

        // A failed write goes out again after `fresh`, whether the CDN answers or
        // not. The store never takes it over a newer record.
        let mut unsaved: Vec<(&Key, &mut Entry)> = self
            .entries
            .iter_mut()
            .filter(|(_, e)| e.unsaved.is_some_and(|at| now.since(at) >= fresh))
            .collect();
        unsaved.sort_unstable_by(|a, b| a.0.cmp(b.0));
        for (key, entry) in unsaved {
            entry.unsaved = None;
            if self.persistence == Persistence::Store {
                out.push(Action::StorePut {
                    key: key.clone(),
                    record: entry.version.clone(),
                });
            }
        }

        if self.sweep_due(now) {
            self.last_sweep = now;
            out.push(Action::StoreSweep {
                unused_before: now.minus(self.cfg.store_idle),
            });
        }
    }

    fn sweep_due(&self, now: Time) -> bool {
        let cdn_recent = self
            .last_cdn_answer
            .is_some_and(|t| now.since(t) < self.cfg.sweep_only_if_cdn_answered_within);
        self.persistence == Persistence::Store
            && cdn_recent
            && now.since(self.last_sweep) >= self.cfg.sweep_every
    }

    fn mark_used(&mut self, key: &Key, now: Time, out: &mut Vec<Action>) {
        let Some(entry) = self.entries.get_mut(key) else {
            return;
        };
        entry.used_at = now;
        if self.persistence == Persistence::MemoryOnly
            || now.since(entry.touched_at) < self.cfg.store_touch_every
        {
            return;
        }
        entry.touched_at = now;
        out.push(Action::StoreTouch { key: key.clone() });
    }

    /// Asks the CDN about a copy in memory, with nobody waiting on the answer.
    fn refresh(&mut self, now: Time, key: &Key, out: &mut Vec<Action>) {
        if self.flights.contains_key(key) || self.backing_off(key, now) {
            return;
        }
        let Some(entry) = self.entries.get(key) else {
            return;
        };
        let (cdn_key, etag) = (entry.cdn_key.clone(), entry.version.etag.clone());
        self.fetch(now, key.clone(), cdn_key, Some(etag), Vec::new(), out);
    }

    fn backing_off(&self, key: &Key, now: Time) -> bool {
        self.backoff.get(key).is_some_and(|b| now < b.until)
    }

    fn fetch(
        &mut self,
        now: Time,
        key: Key,
        cdn_key: CdnKey,
        etag: Option<ETag>,
        waiters: Vec<Waiter>,
        out: &mut Vec<Action>,
    ) {
        let fetch = FetchId(self.next_fetch);
        self.next_fetch += 1;
        out.push(Action::Fetch {
            key: key.clone(),
            fetch,
            cdn_key: cdn_key.clone(),
            etag,
        });
        let stage = Stage::Fetching {
            fetch,
            sent: now,
            late: Vec::new(),
        };
        let flight = Flight {
            cdn_key,
            waiters,
            stage,
        };
        self.flights.insert(key, flight);
    }

    fn insert(
        &mut self,
        now: Time,
        key: Key,
        cdn_key: CdnKey,
        version: Record,
        validity: Validity,
    ) {
        self.bytes += version.body.len();
        let entry = Entry {
            version,
            cdn_key,
            validity,
            used_at: now,
            touched_at: now,
            history: VecDeque::new(),
            unsaved: None,
            missing: false,
        };
        self.entries.insert(key, entry);
    }

    /// Drops matching entries from memory.
    fn evict(&mut self, mut gone: impl FnMut(&Key, &Entry) -> bool) {
        let bytes = &mut self.bytes;
        self.entries.retain(|k, e| {
            if !gone(k, e) {
                return true;
            }
            *bytes -= e.version.body.len();
            false
        });
    }

    fn put(&self, key: &Key, version: &Record, out: &mut Vec<Action>) {
        if self.persistence == Persistence::MemoryOnly {
            return;
        }
        out.push(Action::StorePut {
            key: key.clone(),
            record: version.clone(),
        });
    }
}

/// Whether `version` was published after `ours`. Without both dates there's no telling.
fn republished(version: &Record, ours: &Record) -> bool {
    matches!((version.published, ours.published), (Some(new), Some(old)) if new > old)
}

fn holds(entry: &Entry, if_none_match: Option<&ETag>) -> Holds {
    let Some(etag) = if_none_match else {
        return Holds::Older;
    };
    if *etag == entry.version.etag {
        return Holds::Current;
    }
    if entry.history.contains(etag) {
        return Holds::Older;
    }
    Holds::Unknown
}

/// The reply when the router's copy is ours or older.
fn serve(entry: &Entry, if_none_match: Option<&ETag>) -> Reply {
    if if_none_match == Some(&entry.version.etag) {
        return Reply::NotModified;
    }
    Reply::Ok(entry.version.clone())
}

/// The reply after the CDN's `verdict`, for a router holding `if_none_match`.
fn answer(entry: Option<&Entry>, if_none_match: Option<&ETag>, verdict: Verdict) -> Reply {
    let Some(entry) = entry else {
        return verdict.without_copy();
    };
    match holds(entry, if_none_match) {
        Holds::Current | Holds::Older => serve(entry, if_none_match),
        // The CDN vouched for ours after the router got its version, so ours is newer.
        Holds::Unknown if verdict == Verdict::Confirmed => serve(entry, None),
        // Can't tell which is newer: never move a router to a copy that might be older.
        Holds::Unknown => Reply::NotModified,
    }
}

fn reply(id: ReqId, reply: Reply) -> Action {
    Action::Reply { id, reply }
}
