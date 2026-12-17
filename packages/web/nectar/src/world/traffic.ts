import { hash } from './ids';
import { ago } from './time';
import type { Client, Operation, Organization, Plan, Project } from './types';
import type { TargetNode } from './world';

const hour = 3_600_000;
const day = 24 * hour;
const week = 7 * day;

/** How many days of usage each plan keeps (`commerce/constants.ts` in the API). */
export const retentionDays: Record<Plan, number> = { HOBBY: 7, PRO: 90, ENTERPRISE: 365 };

/** The operations a month a plan comes with (`commerce/constants.ts` in the API). 0 is no limit. */
export const includedOperations: Record<Plan, number> = { HOBBY: 1_000_000, PRO: 0, ENTERPRISE: 0 };

/** The operations a month the organization may send before ingestion pauses. 0 is no limit. */
export const operationsLimit = (organization: Organization) =>
  organization.plan === 'ENTERPRISE'
    ? 0
    : (organization.operations ?? includedOperations[organization.plan]);

/**
 * The earliest moment a usage read may start from: the UTC day one past the retention, as in the
 * API's `usage-retention.ts`.
 */
export const retentionBoundary = (now: Date, plan: Plan) =>
  Math.floor((now.getTime() - (retentionDays[plan] + 1) * day) / day) * day;

/** Change a week, for a trend that is going up. */
const slope = 0.12;
// A trend levels off: months back, a project had at most this much more or less than now.
const reach = 0.6;

// More in the working day than at night, more on weekdays than at the weekend. Both average 1.
const byHour = (at: number) =>
  1 + 0.45 * Math.sin(((new Date(at).getUTCHours() - 9) / 24) * 2 * Math.PI);
const byWeekday = (at: number) => ([0, 6].includes(new Date(at).getUTCDay()) ? 0.75 : 1.1);

const tiltOf = (project: Project) =>
  project.traffic?.trend === 'up' ? slope : project.traffic?.trend === 'down' ? -slope : 0;

/**
 * A project's requests in the hour from `start` when nothing unusual happens. The trend is counted
 * from the start of today, so the last week comes to the project's `weekly`.
 */
function usual(project: Project, start: number, today: number, born: number): number {
  if (!project.traffic || start < born) {
    return 0;
  }
  const weeks = (start - today) / week + 0.5;
  const trend = 1 + reach * Math.tanh((tiltOf(project) * weeks) / reach);
  return (project.traffic.weekly / 168) * trend * byHour(start) * byWeekday(start);
}

// A project sends usage once it has operations and clients, from the day it was made.
const sends = (project: Project) =>
  project.traffic != null && !!project.operations?.length && !!project.clients?.length;
const bornOf = (project: Project, now: Date) => new Date(ago(now, project.created)).getTime();

// The share of its limit at which the API warns an organization (`rate-limit/limiter.ts`).
const warningShare = 0.9;

export type Month = {
  start: number;
  end: number;
  /** The operations ingested in it so far. */
  total: number;
  /** When it passed nine tenths of its limit, and what it had used by then. */
  warned?: { at: number; total: number };
  /** When the organization passed its limit, after which nothing is ingested until the month ends. */
  pausedAt?: number;
};

const months = new WeakMap<Organization, Map<string, Month>>();

/**
 * One calendar month (UTC) of an organization's usage, as the plan counts it. It is not bound by
 * retention, so it is summed from the projects' usual hours and not from the hourly counts.
 */
export function monthOf(organization: Organization, now: Date, year: number, month: number): Month {
  let held = months.get(organization);
  if (!held) {
    held = new Map();
    months.set(organization, held);
  }
  const key = `${now.getTime()}|${year}|${month}`;
  const made = held.get(key);
  if (made) {
    return made;
  }
  const start = Date.UTC(year, month, 1);
  const end = Date.UTC(year, month + 1, 1);
  const today = Math.floor(now.getTime() / day) * day;
  const limit = operationsLimit(organization);
  const projects = organization.projects
    .filter(sends)
    .map(project => [project, bornOf(project, now)] as const);
  const counted: Month = { start, end, total: 0 };
  for (let at = start; at < Math.min(end, now.getTime()); at += hour) {
    const part = Math.min(1, (now.getTime() - at) / hour);
    for (const [project, born] of projects) {
      counted.total += usual(project, at, today, born) * part;
    }
    if (limit > 0 && !counted.warned && counted.total >= limit * warningShare) {
      counted.warned = { at: at + hour, total: Math.round(counted.total) };
    }
    if (limit > 0 && counted.total >= limit) {
      counted.pausedAt = at + hour;
      break;
    }
  }
  counted.total = Math.round(counted.total);
  held.set(key, counted);
  return counted;
}

/** Whether ingestion is paused at a moment, because the month's limit was passed before it. */
export function pausedAt(organization: Organization, now: Date, moment: number): boolean {
  const date = new Date(moment);
  const paused = monthOf(organization, now, date.getUTCFullYear(), date.getUTCMonth()).pausedAt;
  return paused != null && moment >= paused;
}

/** A number from `low` to `high` that is the same for the same key on every load. */
const noise = (key: string, low: number, high: number) =>
  low + (hash(key) / 0xffffffff) * (high - low);

// Production takes nearly all of a project's traffic, and the other targets a little each.
const weightOf = (slug: string) =>
  slug === 'production' ? 100 : slug === 'staging' ? 8 : slug === 'development' ? 3 : 1;

const shareOf = (target: TargetNode) => {
  const all = target.project.data.targets;
  const total = all.reduce((sum, one) => sum + weightOf(one.slug), 0);
  return weightOf(target.data.slug) / total;
};

// Newer versions of a client send more: each takes about half of what is left.
const versionShares = (client: Client) => {
  const raw = client.versions.map((_, index) => 0.5 ** index);
  const total = raw.reduce((sum, one) => sum + one, 0);
  return raw.map(one => one / total);
};

/** The operation's id in usage: the same for the same document, as the API's hash is. */
export const operationHash = (operation: Operation) =>
  hash(operation.document, 1).toString(16).padStart(8, '0') +
  hash(operation.document, 2).toString(16).padStart(8, '0');

// Response times fall into buckets that grow by a quarter each, from 1 ms to about 45 s.
export const bucketCount = 49;
/** Where a latency bucket starts, in milliseconds. */
export const boundOf = (index: number) => 1.25 ** index;

// How much slower answers get as load rises through the day, and during an incident.
const slowdowns = [0.9, 0.95, 1, 1.1, 1.25, 2.6];
const incidentLevel = slowdowns.length - 1;

const erf = (x: number) => {
  const t = 1 / (1 + 0.3275911 * Math.abs(x));
  const y =
    1 -
    ((((1.061405429 * t - 1.453152027) * t + 1.421413741) * t - 0.284496736) * t + 0.254829592) *
      t *
      Math.exp(-x * x);
  return x >= 0 ? y : -y;
};

/** How far response times scatter around the usual one. */
export const scatter = 0.55;

/** The share of an operation's requests in each bucket, for a usual response time. */
function spread(median: number): number[] {
  const sigma = scatter;
  const below = (bound: number) =>
    0.5 * (1 + erf((Math.log(bound) - Math.log(median)) / (sigma * Math.SQRT2)));
  return Array.from({ length: bucketCount }, (_, index) =>
    index === bucketCount - 1
      ? 1 - below(boundOf(index))
      : below(boundOf(index + 1)) - (index === 0 ? 0 : below(boundOf(index))),
  );
}

export type Durations = { avg: number; p75: number; p90: number; p95: number; p99: number };

/** The response times a set of latency bucket counts stands for. Counts from several targets add up. */
export function durationsFrom(buckets: Float64Array): Durations {
  const total = buckets.reduce((sum, one) => sum + one, 0);
  if (total === 0) {
    return { avg: 0, p75: 0, p90: 0, p95: 0, p99: 0 };
  }
  const at = (share: number) => {
    let seen = 0;
    for (let index = 0; index < bucketCount; index++) {
      const inside = buckets[index]!;
      if (seen + inside >= share * total) {
        const part = inside === 0 ? 0 : (share * total - seen) / inside;
        return Math.round(boundOf(index) + (boundOf(index + 1) - boundOf(index)) * part);
      }
      seen += inside;
    }
    return Math.round(boundOf(bucketCount));
  };
  const sum = buckets.reduce(
    (all, inside, index) => all + (inside * (boundOf(index) + boundOf(index + 1))) / 2,
    0,
  );
  return {
    avg: Math.round(sum / total),
    p75: at(0.75),
    p90: at(0.9),
    p95: at(0.95),
    p99: at(0.99),
  };
}

/** One operation as one version of one client sends it: the smallest thing usage is counted for. */
export type Atom = { operation: Operation; hash: string; client: string; version: string };

type Line = Atom & {
  /** Requests, and failed requests, up to the start of each hour of the window. */
  requests: Float64Array;
  failures: Float64Array;
};

export type Traffic = {
  atoms: readonly Atom[];
  /** Requests between two moments from the atoms picked. Nothing has happened after now. */
  requests(pick: (atom: Atom) => boolean, from: number, to: number): number;
  failures(pick: (atom: Atom) => boolean, from: number, to: number): number;
  durations(pick: (atom: Atom) => boolean, from: number, to: number): Durations;
  /** The requests behind `durations`, counted by latency bucket. */
  buckets(pick: (atom: Atom) => boolean, from: number, to: number): Float64Array;
  /** The whole hours usage is held for: the first one's start, and how many there are. */
  first: number;
  hours: number;
  /** One atom in one of those hours: its counts, and its usual response time then, in ms. */
  inHour(atom: Atom, index: number): { requests: number; failures: number; usual: number };
};

const everything = () => true;

const empty: Traffic = {
  atoms: [],
  requests: () => 0,
  failures: () => 0,
  durations: () => durationsFrom(new Float64Array(bucketCount)),
  buckets: () => new Float64Array(bucketCount),
  first: 0,
  hours: 0,
  inHour: () => ({ requests: 0, failures: 0, usual: 0 }),
};

const models = new WeakMap<TargetNode, Map<string, Traffic>>();

/**
 * A target's usage, worked out once for a session. Every total, chart and percentile is summed
 * from the same hourly counts per operation, client and version, so the parts always add up.
 *
 * An hour's counts depend on the hour itself and not on when they are asked for, apart from the
 * trend, which is counted from the start of today so the last week comes to the project's `weekly`.
 */
export function trafficOf(target: TargetNode, now: Date): Traffic {
  const project = target.project.data;
  const organization = target.project.organization.data;
  const { traffic, operations = [], clients = [] } = project;
  // A target made in the session is not one of the project's written ones, and has sent nothing.
  if (!traffic || !sends(project) || !project.targets.includes(target.data)) {
    return empty;
  }
  let held = models.get(target);
  if (!held) {
    held = new Map();
    models.set(target, held);
  }
  // The plan sets how far back usage is kept, and with the limit, when ingestion pauses.
  const session = `${now.getTime()}|${organization.plan}|${operationsLimit(organization)}`;
  const made = held.get(session);
  if (made) {
    return made;
  }

  const key = `${target.project.organization.data.slug}/${project.slug}/${target.data.slug}`;
  const end = now.getTime();
  const days = retentionDays[organization.plan] + 2;
  const first = Math.floor((end - days * day) / hour) * hour;
  const hours = Math.floor((end - first) / hour) + 1;
  const today = Math.floor(end / day) * day;
  const born = bornOf(project, now);
  const incident = traffic.incident;
  const incidentStart = incident
    ? today - incident.daysAgo * day + incident.atHour * hour
    : Number.POSITIVE_INFINITY;
  const inIncident = (start: number) =>
    incident != null && start >= incidentStart && start < incidentStart + incident.hours * hour;

  const rate = new Float64Array(hours);
  const level = new Uint8Array(hours);
  for (let index = 0; index < hours; index++) {
    const start = first + index * hour;
    const load = byHour(start);
    // Nothing is counted while ingestion is paused, which leaves a hole to the end of the month.
    rate[index] = pausedAt(organization, now, start)
      ? 0
      : usual(project, start, today, born) * shareOf(target);
    level[index] = inIncident(start)
      ? incidentLevel
      : Math.max(0, Math.min(4, Math.round(((load - 0.55) / 0.9) * 4)));
  }
  const wobble = (name: string, low: number, high: number) =>
    Float64Array.from({ length: hours }, (_, index) =>
      noise(`${key}|${name}@${first + index * hour}`, low, high),
    );

  const operationTotal = operations.reduce((sum, one) => sum + (one.share ?? 1), 0);
  const lines: Line[] = [];
  const spreads = new Map<Operation, number[][]>();
  const versionWobble = new Map<string, Float64Array>();

  for (const operation of operations) {
    const senders = clients.filter(
      client => !operation.clients || operation.clients.includes(client.name),
    );
    const senderTotal = senders.reduce((sum, one) => sum + (one.share ?? 1), 0);
    const busy = wobble(`operation ${operation.name}`, 0.85, 1.15);
    const failing = wobble(`failures ${operation.name}`, 0.4, 1.6);
    spreads.set(
      operation,
      slowdowns.map(slower => spread((operation.latency ?? 80) * slower)),
    );
    for (const client of senders) {
      for (const [at, version] of client.versions.entries()) {
        const name = `${client.name}@${version}`;
        const active = versionWobble.get(name) ?? wobble(`client ${name}`, 0.85, 1.15);
        versionWobble.set(name, active);
        const weight =
          ((operation.share ?? 1) / operationTotal) *
          ((client.share ?? 1) / senderTotal) *
          versionShares(client)[at]!;
        const requests = new Float64Array(hours + 1);
        const failures = new Float64Array(hours + 1);
        for (let index = 0; index < hours; index++) {
          // A quiet target has less than one request an hour for most of these. Rounding each up
          // or down by a fixed draw keeps their sum right, where plain rounding would lose them.
          const exact = rate[index]! * weight * busy[index]! * active[index]!;
          const draw = (busy[index]! * 7919 + active[index]! * 104_729) % 1;
          const count = Math.floor(exact + draw);
          const bad = Math.min(
            count,
            Math.round(
              count *
                (operation.failing ?? 0.002) *
                failing[index]! *
                (level[index] === incidentLevel ? 25 : 1),
            ),
          );
          requests[index + 1] = requests[index]! + count;
          failures[index + 1] = failures[index]! + bad;
        }
        lines.push({
          operation,
          hash: operationHash(operation),
          client: client.name,
          version,
          requests,
          failures,
        });
      }
    }
  }

  // What had been counted by a moment: the whole hours before it, and the part of its own hour.
  const by = (sums: Float64Array, moment: number) => {
    const position = (Math.min(Math.max(moment, first), end) - first) / hour;
    const whole = Math.min(hours, Math.floor(position));
    const within = whole < hours ? sums[whole + 1]! - sums[whole]! : 0;
    return sums[whole]! + Math.floor(within * (position - whole));
  };
  const between =
    (which: 'requests' | 'failures') =>
    (pick: (atom: Atom) => boolean, from: number, to: number) =>
      to <= from
        ? 0
        : lines.reduce(
            (sum, line) => (pick(line) ? sum + by(line[which], to) - by(line[which], from) : sum),
            0,
          );

  const model: Traffic = {
    atoms: lines,
    requests: between('requests'),
    failures: between('failures'),
    durations(pick, from, to) {
      return durationsFrom(model.buckets(pick, from, to));
    },
    buckets(pick, from, to) {
      const buckets = new Float64Array(bucketCount);
      const start = Math.max(0, Math.floor((Math.max(from, first) - first) / hour));
      const stop = Math.min(hours, Math.ceil((Math.min(to, end) - first) / hour));
      for (const line of lines) {
        if (!pick(line)) {
          continue;
        }
        const levels = spreads.get(line.operation)!;
        for (let index = start; index < stop; index++) {
          const count = line.requests[index + 1]! - line.requests[index]!;
          if (count > 0) {
            const shares = levels[level[index]!]!;
            for (let bucket = 0; bucket < bucketCount; bucket++) {
              buckets[bucket] = buckets[bucket]! + count * shares[bucket]!;
            }
          }
        }
      }
      return buckets;
    },
    first,
    hours,
    inHour(atom, index) {
      const line = atom as Line;
      return {
        requests: line.requests[index + 1]! - line.requests[index]!,
        failures: line.failures[index + 1]! - line.failures[index]!,
        usual: (line.operation.latency ?? 80) * slowdowns[level[index]!]!,
      };
    },
  };
  held.set(session, model);
  return model;
}

/** A project's requests are its targets' requests. */
export const projectRequests = (
  targets: readonly TargetNode[],
  now: Date,
  from: number,
  to: number,
) =>
  targets.reduce((sum, target) => sum + trafficOf(target, now).requests(everything, from, to), 0);

/** A span cut into equal steps, oldest first, as the API's charts ask for it. */
export function overTime<Value>(
  from: number,
  to: number,
  steps: number,
  value: (start: number, end: number) => Value,
): Array<{ date: string; start: number; end: number; value: Value }> {
  const length = (to - from) / Math.max(1, steps);
  return Array.from({ length: Math.max(0, steps) }, (_, index) => {
    const start = Math.round(from + index * length);
    const end = Math.round(from + (index + 1) * length);
    return { date: new Date(start).toISOString(), start, end, value: value(start, end) };
  });
}

/** A slice of a target's usage: some of its atoms, over a span of time. */
export type StatsNode = {
  target: TargetNode;
  traffic: Traffic;
  pick: (atom: Atom) => boolean;
  from: number;
  to: number;
  /** What the slice is the usage of, when it is one schema coordinate's. */
  coordinate?: string;
};

/** A number as the API writes it for people: 7900 is "7.9K". Its `formatNumber`. */
export function formatCount(value: number): string {
  const tier = Math.trunc(Math.log10(Math.abs(value)) / 3);
  return tier <= 0 || !Number.isFinite(tier)
    ? String(value)
    : (value / 10 ** (tier * 3)).toFixed(1) + ['', 'K', 'M', 'G', 'T', 'P', 'E'][tier];
}

/** A percentage as the API writes it for people. Its `formatPercentage`. */
export const formatPercentage = (percentage: number) =>
  percentage < 0.01 ? '<0.01%' : `${percentage.toFixed(2)}%`;
