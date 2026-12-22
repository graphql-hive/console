//! Deterministic simulation of router pods <-> proxy replicas <-> CDN (<-> store).
//!
//! Every run is driven by one seed: the CDN goes down and comes back, answers
//! 5xx or never answers, publishes new versions and revokes a key; replicas
//! restart and lose their memory; the store fails reads and writes; router pods
//! restart and reconnect to other replicas. Routers only ever talk to the proxy.
//! Each run ends with a calm phase where nothing fails.
//!
//! The store is the real `Store` code on object_store's in-memory backend, with
//! failures from the seed and modified times from the simulation's clock.
//!
//! Swarm: the seed switches each fault fully off in about half the runs, and
//! scales it by 1/4 to 4 otherwise, so rare combinations come up too. A failing
//! seed prints its switches.
//!
//! Every seed runs twice, and both runs must see the same events and actions: a
//! seed that isn't a repro is a bug (a walk over a `HashMap`, say).
//!
//! Checked on every step:
//! - no rollback: a router never gets a version older than the one it holds
//! - isolation: a body only ever reaches a router whose key may read it
//! - revocation: a replica that got a 401 for a key never serves it a body again,
//!   and once the CDN has been reliable for a while it serves a revoked key nothing
//! - backoff: after a failed CDN request, the next one for that key waits
//! - availability: a router with no copy gets a body, before its own timeout, when
//!   the replica it asked, or the store, has one
//! - bounded lag: while the CDN works, whichever replica a router asks leaves it at
//!   most `fresh` plus one CDN round trip behind the latest publish
//! - dedup: one CDN request per key per replica at a time
//! - no sweep during an outage, and a sweep that didn't fail leaves nothing unused
//! - every request to a live replica is answered exactly once
//!
//! Checked at the end: after the calm phase every router runs the latest version,
//! and the store (if any) holds it.
//!
//! `SIM_SEEDS=n` runs n seeds (default 200), `SIM_SEED=s` runs one seed with a trace.

use std::cmp::Reverse;
use std::collections::{BinaryHeap, HashMap, HashSet, VecDeque};
use std::fmt;
use std::hash::{DefaultHasher, Hasher};
use std::sync::{Arc, Mutex};
use std::time::Duration;

use bytes::Bytes;
use futures::stream::{self, BoxStream, StreamExt, TryStreamExt};
use hive_cdn_proxy::core::{
    Action, CdnKey, Config, Cred, ETag, FetchId, Input, Key, Persistence, Proxy, Record, Reply,
    ReqId, Time, Upstream,
};
use hive_cdn_proxy::store::Store;
use object_store::memory::InMemory;
use object_store::path::Path as ObjectPath;
use object_store::{
    CopyOptions, GetOptions, GetResult, ListResult, MultipartUpload, ObjectMeta, ObjectStore,
    PutMultipartOptions, PutOptions, PutPayload, PutResult,
};

/// The simulation's clock: milliseconds from the start of the run.
type Millis = u64;

fn ms(d: Duration) -> Millis {
    d.as_millis() as Millis
}

/// Set by the first failing seed, so the other threads stop instead of running on.
static FAILED: std::sync::atomic::AtomicBool = std::sync::atomic::AtomicBool::new(false);

#[derive(Debug)]
struct Rng(u64);

impl Rng {
    fn next(&mut self) -> u64 {
        // splitmix64: tiny, and the same sequence forever, so a seed stays a repro
        self.0 = self.0.wrapping_add(0x9e37_79b9_7f4a_7c15);
        let mut z = self.0;
        z = (z ^ (z >> 30)).wrapping_mul(0xbf58_476d_1ce4_e5b9);
        z = (z ^ (z >> 27)).wrapping_mul(0x94d0_49bb_1331_11eb);
        z ^ (z >> 31)
    }
    fn range(&mut self, lo: u64, hi: u64) -> u64 {
        lo + self.next() % (hi - lo + 1)
    }
    fn chance(&mut self, p: f64) -> bool {
        (self.next() as f64 / u64::MAX as f64) < p
    }
    fn millis(&mut self, lo: u64, hi: u64) -> Duration {
        Duration::from_millis(self.range(lo, hi))
    }
    fn pick(&mut self, n: usize) -> usize {
        (self.next() % n as u64) as usize
    }
}

#[derive(Clone, Debug)]
enum StoreOp {
    Load(Key),
    Put(Key, Record),
    Touch(Key),
    Delete(Key),
    DeleteCred(Cred),
    Sweep(Time),
}

#[derive(Clone, Debug)]
enum Ev {
    RouterPoll(usize),
    ToReplica {
        rep: usize,
        gen: u64,
        input: Input,
    },
    ProxyReply {
        r: usize,
        req: u64,
        reply: Reply,
    },
    RouterTimeout {
        r: usize,
        req: u64,
    },
    CdnArrive {
        rep: usize,
        gen: u64,
        key: Key,
        fetch: FetchId,
        cdn_key: CdnKey,
        etag: Option<ETag>,
    },
    StoreArrive {
        rep: usize,
        gen: u64,
        op: StoreOp,
    },
    Tick(usize),
    Publish(usize),
    CdnUp(bool),
    Restart(usize),
    Revoke(usize),
}

struct Router {
    target: usize,
    cdn_key: CdnKey,
    /// (etag, version) of the supergraph it runs.
    held: Option<(ETag, u32)>,
    replica: Option<usize>,
    /// The request it waits on.
    pending: Option<u64>,
}

struct Params {
    replicas: usize,
    routers: usize,
    targets: usize,
    persistence: Persistence,
    store_fail: f64,
    /// Most a store request takes to arrive.
    store_lat: Millis,
    cdn_fail: f64,
    cdn_lost: f64,
    /// Share of CDN answers that take almost the whole upstream timeout.
    cdn_slow: f64,
    /// Average gap between publishes.
    publish_every: Millis,
    /// Router poll interval range.
    poll: (Millis, Millis),
    /// Chance per poll that the router pod is replaced by a new one with nothing.
    pod_restart: f64,
    /// Worst case for consistency: every poll goes to a different replica.
    hop_every_poll: bool,
    cdn_outages: bool,
    replica_restarts: bool,
    /// Some routers use a spare key, which gets revoked.
    revoke: bool,
    /// One in a while a router uses a key the CDN never knew.
    bogus: bool,
    /// The swarm switches, printed with a failure.
    swarm: String,
    lat_max: Millis,
    upstream_timeout: Millis,
    router_timeout: Millis,
    duration: Millis,
    calm: Millis,
    cfg: Config,
}

struct World {
    seed: u64,
    rng: Rng,
    p: Params,
    now: Millis,
    seq: u64,
    queue: BinaryHeap<Reverse<(Millis, u64)>>,
    events: HashMap<u64, Ev>,
    trace: VecDeque<String>,
    verbose: bool,

    cdn_up: bool,
    cdn_last_up: Millis,
    /// Latest version per target. Version v has ETag "t{t}-v{v}".
    latest: Vec<u32>,
    /// When each version went live: published[t][v - 1].
    published: Vec<Vec<Millis>>,
    /// Last moment the CDN was down.
    cdn_down_last: Option<Millis>,
    req_sent: HashMap<u64, Millis>,
    /// Requests with no copy sent to a replica that had one: they must get a body.
    must_answer: HashMap<u64, usize>,
    /// Revocation time of each target's spare key.
    revoked_at: Vec<Option<Millis>>,

    /// The real store, on objects shared by every replica, like one bucket.
    store: Store,
    objects: Arc<SimObjects>,
    /// Runs the store's async code; it never waits, since the objects are in memory.
    rt: tokio::runtime::Runtime,
    /// When each replica's last store write arrives: they go out in order, like
    /// the server's write queue.
    store_next: Vec<Millis>,
    /// Every key a router can ask for.
    keys: Vec<Key>,
    /// Since when each key has been in the store without a break.
    store_since: HashMap<Key, Millis>,
    /// A running hash of every event, input and action, to compare two runs.
    hash: DefaultHasher,
    /// Every line that went into the hash, when looking for where two runs part.
    lines: Option<Vec<String>>,
    req_arrived: HashMap<u64, Millis>,

    cores: Vec<Proxy>,
    gens: Vec<u64>,
    in_fetch: HashSet<(usize, u64, Key)>,
    /// When a replica's last CDN request for a key failed, until something else comes back.
    failed_at: HashMap<(usize, u64, Key), Millis>,
    /// Credentials each replica process got a 401 for.
    saw_401: HashSet<(usize, u64, Cred)>,
    req_keys: HashMap<u64, (Key, CdnKey)>,

    routers: Vec<Router>,
    next_req: u64,
    /// Requests delivered to a replica: (rep, gen) -> unanswered request ids.
    open: HashMap<(usize, u64), HashMap<u64, Millis>>,
    answered: HashSet<u64>,
}

fn target_path(t: usize) -> String {
    format!("/artifacts/v1/t{t}/supergraph")
}

fn parse_body(body: &Bytes) -> (usize, u32) {
    let s = std::str::from_utf8(body).unwrap();
    let (t, v) = s.trim_start_matches('t').split_once("-v").unwrap();
    (t.parse().unwrap(), v.parse().unwrap())
}

impl World {
    fn new(seed: u64, verbose: bool) -> World {
        let mut rng = Rng(seed);
        let mut swarm = Swarm::default();
        let tiny_bytes = swarm.on(&mut rng, "tiny_bytes");
        let cfg = Config {
            fresh: rng.millis(1_000, 10_000),
            idle: rng.millis(20_000, 300_000),
            history: rng.range(1, 4) as usize,
            max_bytes: if tiny_bytes { 20 } else { 1 << 20 },
            store_touch_every: rng.millis(5_000, 60_000),
            store_idle: rng.millis(60_000, 600_000),
            sweep_every: rng.millis(5_000, 60_000),
            sweep_only_if_cdn_answered_within: rng.millis(5_000, 60_000),
            retry_min: Duration::from_secs(1),
            retry_max: rng.millis(2_000, 30_000),
            max_revoked: 10_000,
        };
        let lat_max = rng.range(1, 300);
        let upstream_timeout = [1_000, 5_000, 15_000][rng.pick(3)];
        let persistence = if swarm.on(&mut rng, "persistence") {
            Persistence::Store
        } else {
            Persistence::MemoryOnly
        };
        let mut p = Params {
            replicas: rng.range(1, 3) as usize,
            hop_every_poll: swarm.on(&mut rng, "hop_every_poll"),
            routers: rng.range(2, 10) as usize,
            targets: rng.range(1, 3) as usize,
            persistence,
            store_fail: swarm.rate(&mut rng, "store_fail", 0.2),
            store_lat: swarm.rate(&mut rng, "store_lat", lat_max as f64) as Millis,
            cdn_fail: swarm.rate(&mut rng, "cdn_fail", 0.1),
            cdn_lost: swarm.rate(&mut rng, "cdn_lost", 0.05),
            cdn_slow: swarm.rate(&mut rng, "cdn_slow", 0.1),
            cdn_outages: swarm.on(&mut rng, "cdn_outages"),
            replica_restarts: swarm.on(&mut rng, "replica_restarts"),
            revoke: swarm.on(&mut rng, "revoke"),
            bogus: swarm.on(&mut rng, "bogus"),
            publish_every: if swarm.on(&mut rng, "publish_bursts") {
                2_000
            } else {
                [20_000, 120_000][rng.pick(2)]
            },
            poll: [(5_000, 10_000), (500, 2_000)][rng.pick(2)],
            pod_restart: swarm.rate(&mut rng, "pod_restart", 0.05),
            lat_max,
            upstream_timeout,
            router_timeout: 2 * upstream_timeout + 4 * lat_max,
            duration: 30 * 60_000,
            calm: 3 * 60_000,
            swarm: String::new(),
            cfg,
        };
        if p.hop_every_poll {
            p.replicas = 2;
        }
        // a forgotten revocation is only safe once its stored copies are gone,
        // which a failed delete can prevent: see `Config::max_revoked`
        if p.persistence == Persistence::MemoryOnly && swarm.on(&mut rng, "tiny_revoked") {
            p.cfg.max_revoked = 1;
        }
        // every target has a router on its main key, which must end on the latest version
        p.routers = p.routers.max(p.targets);
        p.swarm = swarm.line();
        // the records under a prefix with or without its slash, or none
        let prefix = ["", "proxy/", "proxy"][rng.pick(3)];
        let objects = Arc::new(SimObjects {
            inner: InMemory::new(),
            state: Arc::new(Mutex::new(StoreState {
                rng: Rng(seed ^ 0x5eed),
                fail: 0.0,
                now: 0,
                failed: false,
                written: HashMap::new(),
            })),
        });
        let mut w = World {
            seed,
            rng,
            now: 0,
            seq: 0,
            queue: BinaryHeap::new(),
            events: HashMap::new(),
            trace: VecDeque::new(),
            verbose,
            cdn_up: true,
            cdn_last_up: 0,
            latest: vec![1; p.targets],
            published: vec![vec![0]; p.targets],
            cdn_down_last: None,
            req_sent: HashMap::new(),
            must_answer: HashMap::new(),
            revoked_at: vec![None; p.targets],
            store: Store::new(objects.clone(), prefix),
            objects,
            rt: tokio::runtime::Builder::new_current_thread()
                .enable_time()
                .build()
                .unwrap(),
            store_next: vec![0; p.replicas],
            keys: Vec::new(),
            store_since: HashMap::new(),
            hash: DefaultHasher::new(),
            lines: None,
            req_arrived: HashMap::new(),
            cores: (0..p.replicas)
                .map(|_| Proxy::new(p.cfg.clone(), p.persistence))
                .collect(),
            gens: vec![0; p.replicas],
            in_fetch: HashSet::new(),
            failed_at: HashMap::new(),
            saw_401: HashSet::new(),
            req_keys: HashMap::new(),
            routers: Vec::new(),
            next_req: 1,
            open: HashMap::new(),
            answered: HashSet::new(),
            p,
        };
        if verbose {
            println!("{}", w.p.swarm);
        }
        for r in 0..w.p.routers {
            let target = if r < w.p.targets {
                r
            } else {
                w.rng.pick(w.p.targets)
            };
            let cdn_key = match w.rng.range(0, 9) {
                _ if r < w.p.targets => format!("main-t{target}"),
                0 if w.p.bogus => format!("bogus-{r}"),
                1 | 2 if w.p.revoke => format!("spare-t{target}"),
                _ => format!("main-t{target}"),
            };
            let cdn_key = CdnKey::new(cdn_key);
            w.keys.push(Key::new(&target_path(target), &cdn_key));
            w.routers.push(Router {
                target,
                cdn_key,
                held: None,
                replica: None,
                pending: None,
            });
            let at = w.rng.range(0, 20_000);
            w.at(at, Ev::RouterPoll(r));
        }
        w.keys.sort();
        w.keys.dedup();
        for rep in 0..w.p.replicas {
            w.at(1_000, Ev::Tick(rep));
        }
        if w.p.revoke {
            for t in 0..w.p.targets {
                let at = w.rng.range(60_000, w.p.duration - w.p.calm);
                w.at(at, Ev::Revoke(t));
            }
        }
        // chaos, scheduled up front, all before the calm phase
        let chaos_end = w.p.duration - w.p.calm;
        let mut t = 0;
        loop {
            t += w.rng.range(5_000, 120_000);
            if t >= chaos_end {
                break;
            }
            let ev = match w.rng.range(4, 9) {
                4..=5 if w.p.cdn_outages => Ev::CdnUp(false),
                6 if w.p.cdn_outages => Ev::CdnUp(true),
                7.. if w.p.replica_restarts => Ev::Restart(w.rng.pick(w.p.replicas)),
                _ => continue,
            };
            w.at(t, ev);
        }
        w.at(chaos_end, Ev::CdnUp(true));
        let mut t = 0;
        loop {
            t += w.rng.range(1, 2 * w.p.publish_every);
            if t >= chaos_end {
                break;
            }
            let target = w.rng.pick(w.p.targets);
            w.at(t, Ev::Publish(target));
        }
        w
    }

    fn calm(&self) -> bool {
        self.now >= self.p.duration - self.p.calm
    }

    fn at(&mut self, at: Millis, ev: Ev) {
        self.seq += 1;
        self.events.insert(self.seq, ev);
        self.queue.push(Reverse((at, self.seq)));
    }

    fn after(&mut self, delay: Millis, ev: Ev) {
        self.at(self.now + delay, ev);
    }

    fn lat(&mut self) -> Millis {
        self.rng.range(0, self.p.lat_max)
    }

    fn log(&mut self, line: String) {
        if self.verbose {
            println!("{:>8} {line}", self.now);
        }
        self.trace.push_back(format!("{:>8} {line}", self.now));
        if self.trace.len() > 80 {
            self.trace.pop_front();
        }
    }

    fn fail(&self, msg: String) -> ! {
        FAILED.store(true, std::sync::atomic::Ordering::Relaxed);
        let trace: Vec<&String> = self.trace.iter().collect();
        panic!(
            "seed {} at {}ms: {msg}\n{}\nrerun with SIM_SEED={} for the full trace\nlast events:\n{}",
            self.seed,
            self.now,
            self.p.swarm,
            self.seed,
            trace
                .iter()
                .map(|s| s.as_str())
                .collect::<Vec<_>>()
                .join("\n")
        );
    }

    /// Feeds a line into the run's hash; keeps it too when looking for a difference.
    fn note(&mut self, line: fmt::Arguments) {
        struct Into<'a>(&'a mut DefaultHasher);
        impl fmt::Write for Into<'_> {
            fn write_str(&mut self, s: &str) -> fmt::Result {
                self.0.write(s.as_bytes());
                Ok(())
            }
        }
        let _ = fmt::Write::write_fmt(&mut Into(&mut self.hash), line);
        self.hash.write_u8(0xff);
        if let Some(lines) = &mut self.lines {
            lines.push(line.to_string());
        }
    }

    /// Runs to the end and returns the hash of everything that happened.
    fn run(&mut self) -> u64 {
        while let Some(Reverse((at, id))) = self.queue.pop() {
            if at > self.p.duration {
                break;
            }
            self.now = at;
            if self.cdn_up {
                self.cdn_last_up = at;
            } else {
                self.cdn_down_last = Some(at);
            }
            let ev = self.events.remove(&id).unwrap();
            self.note(format_args!("{at} {ev:?}"));
            self.step(ev);
        }
        self.check_end();
        self.hash.finish()
    }

    fn step(&mut self, ev: Ev) {
        match ev {
            Ev::RouterPoll(r) => self.router_poll(r),
            Ev::ToReplica { rep, gen, input } => self.deliver(rep, gen, input),
            Ev::ProxyReply { r, req, reply } => self.proxy_reply(r, req, reply),
            Ev::RouterTimeout { r, req } => {
                if self.routers[r].pending == Some(req) {
                    self.check_answered(req, "timed out");
                    self.log(format!("router {r} req {req}: proxy timed out"));
                    self.routers[r].replica = None;
                    self.routers[r].pending = None;
                }
            }
            Ev::CdnArrive {
                rep,
                gen,
                key,
                fetch,
                cdn_key,
                etag,
            } => self.cdn_arrive(rep, gen, key, fetch, cdn_key, etag),
            Ev::StoreArrive { rep, gen, op } => self.store_arrive(rep, gen, op),
            Ev::Tick(rep) => {
                let gen = self.gens[rep];
                self.feed(rep, gen, Input::Tick);
                self.after(1_000, Ev::Tick(rep));
            }
            Ev::Publish(t) => {
                self.latest[t] += 1;
                self.published[t].push(self.now);
                self.log(format!("publish t{t} v{}", self.latest[t]));
            }
            Ev::CdnUp(up) => {
                self.cdn_up = up;
                self.log(format!("cdn up={up}"));
            }
            Ev::Restart(rep) => {
                self.gens[rep] += 1;
                self.cores[rep] = Proxy::new(self.p.cfg.clone(), self.p.persistence);
                self.in_fetch.retain(|(r, _, _)| *r != rep);
                self.log(format!("replica {rep} restarted"));
            }
            Ev::Revoke(t) => {
                self.revoked_at[t] = Some(self.now);
                self.log(format!("spare key of t{t} revoked"));
            }
        }
    }

    fn router_poll(&mut self, r: usize) {
        let next = self.rng.range(self.p.poll.0, self.p.poll.1);
        self.after(next, Ev::RouterPoll(r));
        if self.routers[r].pending.is_some() {
            return;
        }
        // a pod restart: the new pod starts with nothing
        if !self.calm() && self.rng.chance(self.p.pod_restart) {
            self.routers[r].held = None;
            self.routers[r].replica = None;
        }
        if self.p.hop_every_poll {
            let next = self.routers[r].replica.map_or(0, |rep| rep + 1);
            self.routers[r].replica = Some(next % self.p.replicas);
        } else if self.routers[r].replica.is_none() || self.rng.chance(0.2) {
            self.routers[r].replica = Some(self.rng.pick(self.p.replicas));
        }
        let req = self.next_req;
        self.next_req += 1;
        self.req_sent.insert(req, self.now);
        let rep = self.routers[r].replica.unwrap();
        let gen = self.gens[rep];
        self.routers[r].pending = Some(req);
        let input = Input::Request {
            id: ReqId(req),
            path: target_path(self.routers[r].target),
            cdn_key: self.routers[r].cdn_key.clone(),
            if_none_match: self.routers[r].held.as_ref().map(|h| h.0.clone()),
        };
        let lat = self.lat();
        self.after(lat, Ev::ToReplica { rep, gen, input });
        let timeout = self.p.router_timeout;
        self.after(timeout, Ev::RouterTimeout { r, req });
    }

    fn deliver(&mut self, rep: usize, gen: u64, input: Input) {
        if gen != self.gens[rep] {
            return; // that process is gone
        }
        if let Input::Upstream { key, result, .. } = &input {
            let key = key.clone();
            self.in_fetch.remove(&(rep, gen, key.clone()));
            match result {
                Upstream::Failed => {
                    self.failed_at.insert((rep, gen, key), self.now);
                }
                Upstream::Unauthorized => {
                    self.saw_401.insert((rep, gen, key.cred.clone()));
                    self.failed_at.remove(&(rep, gen, key));
                }
                _ => {
                    self.failed_at.remove(&(rep, gen, key));
                }
            }
        }
        self.feed(rep, gen, input);
    }

    fn feed(&mut self, rep: usize, gen: u64, input: Input) {
        // what the availability check needs to know before the core runs
        let mut immediate: Option<(u64, bool)> = None;
        if let Input::Request {
            id,
            path,
            cdn_key,
            if_none_match,
        } = &input
        {
            let id = &id.0;
            let key = Key::new(path, cdn_key);
            self.req_keys.insert(*id, (key.clone(), cdn_key.clone()));
            self.req_arrived.insert(*id, self.now);
            let has = self.cores[rep].cached_etag(&key).is_some();
            if if_none_match.is_none() {
                immediate = Some((*id, has));
            }
            self.open
                .entry((rep, gen))
                .or_default()
                .insert(*id, self.now);
            self.log(format!(
                "replica {rep} <- req {id} {path} inm={if_none_match:?} has={has}"
            ));
        }
        self.note(format_args!("{rep} <- {input:?}"));
        let actions = self.cores[rep].handle(Time::from_millis(self.now), input);
        if let Some((id, true)) = immediate {
            self.must_answer.insert(id, rep);
        }
        for action in actions {
            self.act(rep, gen, action);
        }
    }

    fn act(&mut self, rep: usize, gen: u64, action: Action) {
        self.note(format_args!("{rep} -> {action:?}"));
        match action {
            Action::Reply { id, reply } => {
                let id = id.0;
                if self
                    .open
                    .entry((rep, gen))
                    .or_default()
                    .remove(&id)
                    .is_none()
                    || !self.answered.insert(id)
                {
                    self.fail(format!(
                        "replica {rep} answered req {id} twice, or a request it never got"
                    ));
                }
                if matches!(reply, Reply::Ok(_)) {
                    let (key, cdn_key) = self.req_keys[&id].clone();
                    if self.saw_401.contains(&(rep, gen, key.cred.clone())) {
                        self.fail(format!(
                            "replica {rep} served a body to a key the CDN had rejected"
                        ));
                    }
                    // Once the CDN has been reliable for longer than a fresh copy lasts
                    // (plus a backoff and a CDN round trip), every copy was checked with the
                    // CDN since the revocation, so a revoked key gets nothing.
                    let revoked = (0..self.p.targets).any(|t| {
                        self.revoked_at[t].is_some() && cdn_key.as_str() == format!("spare-t{t}")
                    });
                    let reliable_since = self.p.duration - self.p.calm
                        + ms(self.p.cfg.fresh)
                        + ms(self.p.cfg.retry_max)
                        + self.p.router_timeout;
                    if revoked && self.now > reliable_since {
                        self.fail(format!(
                            "replica {rep} served a revoked key after the CDN was back"
                        ));
                    }
                }
                let r = self.routers.iter().position(|ro| ro.pending == Some(id));
                self.log(format!("replica {rep} -> req {id}: {}", short(&reply)));
                if let Some(r) = r {
                    let lat = self.lat();
                    self.after(lat, Ev::ProxyReply { r, req: id, reply });
                }
            }
            Action::Fetch {
                key,
                fetch,
                cdn_key,
                etag,
            } => {
                let path = key.path.clone();
                if let Some(at) = self.failed_at.get(&(rep, gen, key.clone())) {
                    if self.now < at + ms(self.p.cfg.retry_min) {
                        self.fail(format!(
                            "replica {rep} retried {path} {}ms after a failure",
                            self.now - at
                        ));
                    }
                }
                if !self.in_fetch.insert((rep, gen, key.clone())) {
                    self.fail(format!(
                        "replica {rep} sent a second CDN request for {path} while one was out"
                    ));
                }
                self.log(format!(
                    "replica {rep} fetch {fetch:?} {path} etag={etag:?}"
                ));
                if !self.calm() && self.rng.chance(self.p.cdn_lost) {
                    let timeout = self.p.upstream_timeout;
                    self.after(
                        timeout,
                        Ev::ToReplica {
                            rep,
                            gen,
                            input: Input::Upstream {
                                key,
                                fetch,
                                result: Upstream::Failed,
                            },
                        },
                    );
                    return;
                }
                let lat = self.lat();
                self.after(
                    lat,
                    Ev::CdnArrive {
                        rep,
                        gen,
                        key,
                        fetch,
                        cdn_key,
                        etag,
                    },
                );
            }
            Action::StoreLoad { key } => self.store_op(rep, gen, StoreOp::Load(key)),
            Action::StorePut { key, record } => self.store_op(rep, gen, StoreOp::Put(key, record)),
            Action::StoreTouch { key } => self.store_op(rep, gen, StoreOp::Touch(key)),
            Action::StoreDelete { key } => self.store_op(rep, gen, StoreOp::Delete(key)),
            Action::StoreDeleteCred { cred } => self.store_op(rep, gen, StoreOp::DeleteCred(cred)),
            Action::StoreSweep { unused_before } => {
                // the core counts from when the CDN's answer arrived, which can be up to a
                // slow answer later than when the CDN sent it
                let window = ms(self.p.cfg.sweep_only_if_cdn_answered_within)
                    + self.p.upstream_timeout
                    + self.p.lat_max;
                if self.now.saturating_sub(self.cdn_last_up) >= window {
                    self.fail(format!(
                        "replica {rep} swept the store while the CDN was down"
                    ));
                }
                self.store_op(rep, gen, StoreOp::Sweep(unused_before));
            }
        }
    }

    fn store_op(&mut self, rep: usize, gen: u64, op: StoreOp) {
        let mut at = self.now + self.rng.range(0, self.p.store_lat);
        // loads are spawned, writes queue up in order, like the server's write queue
        if !matches!(op, StoreOp::Load(_)) {
            at = at.max(self.store_next[rep]);
            self.store_next[rep] = at;
        }
        self.at(at, Ev::StoreArrive { rep, gen, op });
    }

    /// Runs one store request to the end, against the real store code.
    fn store_arrive(&mut self, rep: usize, gen: u64, op: StoreOp) {
        {
            let mut state = self.objects.state.lock().unwrap();
            state.now = self.now;
            state.fail = if self.calm() { 0.0 } else { self.p.store_fail };
            state.failed = false;
        }
        let store = &self.store;
        match op {
            StoreOp::Load(key) => {
                let record = self.rt.block_on(store.load(&key));
                let lat = self.rng.range(0, self.p.store_lat);
                self.after(
                    lat,
                    Ev::ToReplica {
                        rep,
                        gen,
                        input: Input::StoreLoaded { key, record },
                    },
                );
                return;
            }
            StoreOp::Put(key, record) => {
                if !self.rt.block_on(store.put(&key, &record)) {
                    self.store_failed(rep, gen, key);
                }
            }
            StoreOp::Touch(key) => {
                if !self.rt.block_on(store.touch(&key)) {
                    let lat = self.rng.range(0, self.p.store_lat);
                    let input = Input::StoreMissing { key };
                    self.after(lat, Ev::ToReplica { rep, gen, input });
                }
            }
            StoreOp::Delete(key) => self.rt.block_on(store.delete(&key)),
            StoreOp::DeleteCred(cred) => self.rt.block_on(store.delete_cred(&cred)),
            StoreOp::Sweep(before) => {
                self.rt.block_on(store.sweep(before));
                self.check_swept(before);
            }
        }
        self.track_store();
    }

    fn store_failed(&mut self, rep: usize, gen: u64, key: Key) {
        let lat = self.rng.range(0, self.p.store_lat);
        let input = Input::StoreFailed { key };
        self.after(lat, Ev::ToReplica { rep, gen, input });
    }

    /// A sweep that didn't fail leaves no record unused since `before`.
    fn check_swept(&mut self, before: Time) {
        if self.objects.state.lock().unwrap().failed {
            return;
        }
        let found = self.objects_now();
        let mut last_used: HashMap<&str, Millis> = HashMap::new();
        for (name, at) in &found {
            let record = name.strip_suffix(".used").unwrap_or(name);
            let latest = last_used.entry(record).or_insert(*at);
            *latest = (*latest).max(*at);
        }
        let mut left: Vec<&str> = last_used
            .into_iter()
            .filter(|(_, at)| *at < before.as_millis())
            .map(|(name, _)| name)
            .collect();
        left.sort_unstable();
        if !left.is_empty() {
            self.fail(format!(
                "a sweep left records unused since before {}ms: {left:?}",
                before.as_millis()
            ));
        }
    }

    /// Every object in the store with when it was last written, past the faults.
    fn objects_now(&self) -> Vec<(String, Millis)> {
        let listed = self.objects.inner.list(None).try_collect::<Vec<_>>();
        let found = self.rt.block_on(listed).unwrap();
        let state = self.objects.state.lock().unwrap();
        found
            .into_iter()
            .map(|meta| {
                let name = meta.location.to_string();
                let at = state.written[&name];
                (name, at)
            })
            .collect()
    }

    /// Notes which keys the store holds a readable record for, and since when.
    fn track_store(&mut self) {
        self.objects.state.lock().unwrap().fail = 0.0;
        for key in &self.keys {
            if self.rt.block_on(self.store.load(key)).is_some() {
                self.store_since.entry(key.clone()).or_insert(self.now);
            } else {
                self.store_since.remove(key);
            }
        }
    }

    fn authorized(&self, cdn_key: &CdnKey, path: &str) -> Option<usize> {
        let cdn_key = cdn_key.as_str();
        let t: usize = path
            .trim_start_matches("/artifacts/v1/t")
            .split('/')
            .next()?
            .parse()
            .ok()?;
        if cdn_key == format!("main-t{t}") {
            return Some(t);
        }
        if cdn_key == format!("spare-t{t}") && self.revoked_at[t].is_none() {
            return Some(t);
        }
        None
    }

    fn cdn_arrive(
        &mut self,
        rep: usize,
        gen: u64,
        key: Key,
        fetch: FetchId,
        cdn_key: CdnKey,
        etag: Option<ETag>,
    ) {
        let result = if !self.cdn_up || (!self.calm() && self.rng.chance(self.p.cdn_fail)) {
            Upstream::Failed
        } else {
            match self.authorized(&cdn_key, &key.path) {
                None => Upstream::Unauthorized,
                Some(t) => {
                    let current = format!("t{t}-v{}", self.latest[t]);
                    if etag.as_ref().map(ETag::as_str) == Some(current.as_str()) {
                        Upstream::NotModified
                    } else {
                        // like the real CDN: the publish time, to the second
                        let published = self.published[t][self.latest[t] as usize - 1];
                        Upstream::Ok(Record {
                            body: Bytes::from(current.clone()),
                            etag: ETag::new(current),
                            published: Some(Time::from_millis(published / 1_000 * 1_000)),
                        })
                    }
                }
            }
        };
        let mut lat = self.lat();
        if !self.calm() && self.rng.chance(self.p.cdn_slow) {
            lat += self.rng.range(0, self.p.upstream_timeout - self.p.lat_max);
        }
        self.after(
            lat,
            Ev::ToReplica {
                rep,
                gen,
                input: Input::Upstream { key, fetch, result },
            },
        );
    }

    fn accept(&mut self, r: usize, etag: ETag, body: Bytes) {
        let (t, v) = parse_body(&body);
        let router = &self.routers[r];
        if t != router.target {
            self.fail(format!(
                "router {r} (t{}) got t{t}'s supergraph",
                router.target
            ));
        }
        if router.cdn_key.as_str().starts_with("bogus") {
            self.fail(format!("router {r} with a bogus key got a body"));
        }
        if let Some((_, held)) = &router.held {
            if v < *held {
                self.fail(format!("router {r} rolled back from v{held} to v{v}"));
            }
        }
        self.log(format!("router {r} runs t{t} v{v}"));
        self.routers[r].held = Some((etag, v));
    }

    fn proxy_reply(&mut self, r: usize, req: u64, reply: Reply) {
        if self.routers[r].pending != Some(req) {
            return; // it already timed out and moved on
        }
        match reply {
            Reply::Ok(version) => {
                self.accept(r, version.etag, version.body);
                self.routers[r].pending = None;
                self.check_lag(r, req);
            }
            Reply::NotModified => {
                if self.routers[r].held.is_none() {
                    self.fail(format!("router {r} got 304 without holding anything"));
                }
                self.routers[r].pending = None;
                self.check_lag(r, req);
            }
            Reply::NotFound | Reply::Unauthorized | Reply::Unavailable => {
                if matches!(reply, Reply::Unavailable) {
                    self.check_answered(req, "got 'unavailable'");
                }
                if matches!(reply, Reply::Unavailable) && self.routers[r].held.is_none() {
                    self.check_unavailable(r, req);
                }
                // no fallback: it keeps what it has and asks again on its next poll
                self.routers[r].replica = None;
                self.routers[r].pending = None;
            }
        }
    }

    /// While the CDN works, no replica may leave a router more than `fresh` plus one
    /// CDN round trip behind, whichever replica it asked. So replicas can disagree
    /// only within that window, and only during a publish.
    fn check_lag(&mut self, r: usize, req: u64) {
        let reliable_cdn = self.p.cdn_fail == 0.0 && self.p.cdn_lost == 0.0;
        if !reliable_cdn || !self.routers[r].cdn_key.as_str().starts_with("main") {
            return;
        }
        // A copy holds what the CDN had when it was asked. It's asked again once
        // the copy is stale (at the next tick, every second) or, with a slow CDN,
        // once the last answer is in; that answer can take a timeout too. Polls in
        // between get the copy as it is: never waiting costs up to two timeouts.
        let fresh = ms(self.p.cfg.fresh) + 1_000;
        let bound = fresh.max(self.p.upstream_timeout) + self.p.upstream_timeout;
        let Some(since) = self.req_sent[&req].checked_sub(bound) else {
            return;
        };
        // after an outage a replica in backoff notices the CDN is back only on its next try
        if self
            .cdn_down_last
            .is_some_and(|down| down + ms(self.p.cfg.retry_max) >= since)
        {
            return; // an outage in the window: only "never backwards" holds then
        }
        let t = self.routers[r].target;
        let due = self.published[t].iter().filter(|at| **at <= since).count() as u32;
        let have = self.routers[r].held.as_ref().map_or(0, |h| h.1);
        if have < due {
            self.fail(format!(
                "router {r} left on t{t} v{have} by replica {:?} (req {req} sent {}, cdn down last {:?}); v{due} went live {}ms before it asked",
                self.routers[r].replica,
                self.req_sent[&req],
                self.cdn_down_last,
                self.req_sent[&req] - self.published[t][due as usize - 1]
            ));
        }
    }

    /// A router with no copy asked a replica that had one: it must get a body,
    /// unless that replica restarted and lost the request.
    fn check_answered(&mut self, req: u64, what: &str) {
        let Some(rep) = self.must_answer.get(&req).copied() else {
            return;
        };
        let live = self
            .open
            .get(&(rep, self.gens[rep]))
            .is_some_and(|open| open.contains_key(&req));
        let answered_unavailable = what != "timed out";
        if live || answered_unavailable {
            self.fail(format!(
                "req {req} with no copy {what}, though replica {rep} had a copy"
            ));
        }
    }

    /// A router with nothing got "unavailable": only fine if no copy was around.
    fn check_unavailable(&mut self, r: usize, req: u64) {
        let key = Key::new(
            &target_path(self.routers[r].target),
            &self.routers[r].cdn_key,
        );
        let store_reliable = self.p.store_fail == 0.0;
        let arrived = self.req_arrived[&req];
        // in the store before the request arrived, and never left since
        let held = self
            .store_since
            .get(&key)
            .is_some_and(|since| *since < arrived);
        if self.p.persistence == Persistence::Store && store_reliable && held {
            self.fail(format!(
                "router {r} got 'unavailable' while the store held a copy"
            ));
        }
    }

    fn check_end(&mut self) {
        for (r, router) in self.routers.iter().enumerate() {
            if !router.cdn_key.as_str().starts_with("main") {
                continue;
            }
            let want = self.latest[router.target];
            let have = router.held.as_ref().map(|h| h.1);
            if have != Some(want) {
                self.fail(format!(
                    "after the calm phase router {r} runs {have:?}, latest is v{want}"
                ));
            }
            if self.p.persistence == Persistence::MemoryOnly {
                continue;
            }
            // a write that failed was made again by a later sync
            let key = Key::new(&target_path(router.target), &router.cdn_key);
            self.objects.state.lock().unwrap().fail = 0.0;
            let stored = self.rt.block_on(self.store.load(&key)).map(|r| r.etag);
            let latest = format!("t{}-v{want}", router.target);
            if stored.as_ref().map(ETag::as_str) != Some(latest.as_str()) {
                self.fail(format!(
                    "after the calm phase the store holds {stored:?} for router {r}, latest is {latest}"
                ));
            }
        }
        // anything that arrived within one router timeout of the end may still be in flight
        let cutoff = self.p.duration - self.p.router_timeout;
        for ((rep, gen), ids) in &self.open {
            let stuck: Vec<&u64> = ids
                .iter()
                .filter(|(_, at)| **at < cutoff)
                .map(|(id, _)| id)
                .collect();
            if *gen == self.gens[*rep] && !stuck.is_empty() {
                self.fail(format!("replica {rep} never answered requests {stuck:?}"));
            }
        }
    }
}

/// The swarm switches of one run.
#[derive(Default)]
struct Swarm {
    off: Vec<&'static str>,
    on: Vec<String>,
}

impl Swarm {
    fn on(&mut self, rng: &mut Rng, name: &'static str) -> bool {
        let on = rng.chance(0.5);
        if on {
            self.on.push(name.into());
        } else {
            self.off.push(name);
        }
        on
    }

    /// Off, or `usual` times 1/4, 1/2, 1, 2 or 4.
    fn rate(&mut self, rng: &mut Rng, name: &'static str, usual: f64) -> f64 {
        if !rng.chance(0.5) {
            self.off.push(name);
            return 0.0;
        }
        let scale = [0.25, 0.5, 1.0, 2.0, 4.0][rng.pick(5)];
        self.on.push(format!("{name} x{scale}"));
        usual * scale
    }

    fn line(&self) -> String {
        format!(
            "swarm: off {} | on {}",
            self.off.join(" "),
            self.on.join(", ")
        )
    }
}

/// The store's objects: object_store's own in-memory backend, failing as the seed
/// says, with modified times from the simulation's clock (the sweep reads them).
#[derive(Debug)]
struct SimObjects {
    inner: InMemory,
    state: Arc<Mutex<StoreState>>,
}

#[derive(Debug)]
struct StoreState {
    rng: Rng,
    /// Chance that a request fails.
    fail: f64,
    now: Millis,
    /// Whether a request failed since the simulation last cleared it.
    failed: bool,
    /// When each object was last written.
    written: HashMap<String, Millis>,
}

impl SimObjects {
    fn fault(&self) -> object_store::Result<()> {
        let mut state = self.state.lock().unwrap();
        let fail = state.fail;
        if !state.rng.chance(fail) {
            return Ok(());
        }
        state.failed = true;
        Err(object_store::Error::Generic {
            store: "sim",
            source: "injected failure".into(),
        })
    }
}

fn failed<T: Send + 'static>(
    e: object_store::Error,
) -> BoxStream<'static, object_store::Result<T>> {
    stream::once(async move { Err(e) }).boxed()
}

impl fmt::Display for SimObjects {
    fn fmt(&self, f: &mut fmt::Formatter<'_>) -> fmt::Result {
        write!(f, "SimObjects")
    }
}

#[async_trait::async_trait]
impl ObjectStore for SimObjects {
    async fn put_opts(
        &self,
        location: &ObjectPath,
        payload: PutPayload,
        opts: PutOptions,
    ) -> object_store::Result<PutResult> {
        self.fault()?;
        let put = self.inner.put_opts(location, payload, opts).await?;
        let mut state = self.state.lock().unwrap();
        let now = state.now;
        state.written.insert(location.to_string(), now);
        Ok(put)
    }

    async fn put_multipart_opts(
        &self,
        _: &ObjectPath,
        _: PutMultipartOptions,
    ) -> object_store::Result<Box<dyn MultipartUpload>> {
        unimplemented!("the store never uploads in parts")
    }

    async fn get_opts(
        &self,
        location: &ObjectPath,
        options: GetOptions,
    ) -> object_store::Result<GetResult> {
        self.fault()?;
        self.inner.get_opts(location, options).await
    }

    fn delete_stream(
        &self,
        locations: BoxStream<'static, object_store::Result<ObjectPath>>,
    ) -> BoxStream<'static, object_store::Result<ObjectPath>> {
        if let Err(e) = self.fault() {
            return failed(e);
        }
        self.inner.delete_stream(locations)
    }

    fn list(
        &self,
        prefix: Option<&ObjectPath>,
    ) -> BoxStream<'static, object_store::Result<ObjectMeta>> {
        if let Err(e) = self.fault() {
            return failed(e);
        }
        let state = self.state.clone();
        self.inner
            .list(prefix)
            .map_ok(move |mut meta| {
                let at = state.lock().unwrap().written[meta.location.as_ref()];
                meta.last_modified = chrono::DateTime::from_timestamp_millis(at as i64).unwrap();
                meta
            })
            .boxed()
    }

    async fn list_with_delimiter(
        &self,
        _: Option<&ObjectPath>,
    ) -> object_store::Result<ListResult> {
        unimplemented!("the store never lists by folder")
    }

    async fn copy_opts(
        &self,
        _: &ObjectPath,
        _: &ObjectPath,
        _: CopyOptions,
    ) -> object_store::Result<()> {
        unimplemented!("the store never copies")
    }
}

fn short(reply: &Reply) -> String {
    match reply {
        Reply::Ok(version) => format!("200 {}", version.etag.as_str()),
        Reply::NotModified => "304".into(),
        Reply::NotFound => "404".into(),
        Reply::Unauthorized => "401".into(),
        Reply::Unavailable => "unavailable".into(),
    }
}

#[test]
fn simulation() {
    if let Ok(seed) = std::env::var("SIM_SEED") {
        let seed = seed.parse().unwrap();
        World::new(seed, true).run();
        check_repeatable(seed);
        return;
    }
    let seeds: u64 = std::env::var("SIM_SEEDS")
        .ok()
        .and_then(|s| s.parse().ok())
        .unwrap_or(200);
    let next = std::sync::atomic::AtomicU64::new(0);
    let threads = std::thread::available_parallelism().map_or(4, |n| n.get());
    // each seed is its own world, so seeds run on all cores; a panic in any of them fails the test
    std::thread::scope(|scope| {
        for _ in 0..threads {
            scope.spawn(|| loop {
                let seed = next.fetch_add(1, std::sync::atomic::Ordering::Relaxed);
                if seed >= seeds || FAILED.load(std::sync::atomic::Ordering::Relaxed) {
                    break;
                }
                check_repeatable(seed);
            });
        }
    });
}

/// Runs a seed twice; both runs must see the same events, inputs and actions.
fn check_repeatable(seed: u64) {
    let first = World::new(seed, false).run();
    if World::new(seed, false).run() == first {
        return;
    }
    // again, keeping every line this time, to show where they part
    let lines = || {
        let mut w = World::new(seed, false);
        w.lines = Some(Vec::new());
        w.run();
        (w.lines.take().unwrap(), w.p.swarm.clone())
    };
    let ((a, swarm), (b, _)) = (lines(), lines());
    FAILED.store(true, std::sync::atomic::Ordering::Relaxed);
    let Some(at) = (0..a.len().max(b.len())).find(|i| a.get(*i) != b.get(*i)) else {
        panic!("seed {seed} is not deterministic, though two traced runs matched\n{swarm}");
    };
    let from = at.saturating_sub(5);
    panic!(
        "seed {seed} is not deterministic\n{swarm}\nfirst difference at line {at}:\n  first:  {:?}\n  second: {:?}\nlines before it:\n{}",
        a.get(at),
        b.get(at),
        a[from..at].join("\n")
    );
}
