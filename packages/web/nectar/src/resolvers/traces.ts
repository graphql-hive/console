import type { Resolvers, TracesFilterInput } from '../__generated__/types';
import { connection } from '../answer/connection';
import {
  hostOf,
  sent,
  spansOf,
  subgraphsOf,
  tracesOf,
  type TraceList,
  type TraceNode,
  type Wanted,
} from '../world/traces';
import { trafficOf, type Atom } from '../world/traffic';
import type { TargetNode } from '../world/world';
import { kindOf, typeOf } from './usage';

const day = 86_400_000;

const urlOf = (trace: TraceNode) => `https://${trace.host}${sent.route}`;

// The API's own refusal, word for word.
function guard(target: TargetNode) {
  if (!target.project.organization.data.tracing) {
    throw new Error("You don't have acces to this feature.");
  }
}

const within = (wanted: readonly unknown[] | null | undefined, value: unknown) =>
  !wanted?.length || wanted.includes(value);

/** A filter as a test of one trace. */
function matching(filter: TracesFilterInput | null | undefined) {
  return (trace: TraceNode) =>
    within(filter?.operationNames, trace.atom.operation.name) &&
    within(filter?.clientNames, trace.atom.client) &&
    within(filter?.operationTypes, typeOf[kindOf(trace.atom.operation)]) &&
    within(filter?.success, trace.errorCode === '') &&
    within(filter?.errorCodes, trace.errorCode) &&
    within(filter?.traceIds, trace.id) &&
    within(filter?.httpMethods, sent.method) &&
    within(filter?.httpStatusCodes, sent.status) &&
    within(filter?.httpRoutes, sent.route) &&
    within(filter?.httpHosts, trace.host) &&
    within(filter?.httpUrls, urlOf(trace)) &&
    (!filter?.subgraphNames?.length ||
      trace.subgraphs.some(subgraph => filter.subgraphNames!.includes(subgraph))) &&
    (filter?.duration?.min == null || trace.ms >= filter.duration.min) &&
    (filter?.duration?.max == null || trace.ms <= filter.duration.max);
}

// Without a period the API reads everything it holds.
const spanOf = (
  target: TargetNode,
  now: Date,
  period: { from: string; to: string } | null | undefined,
) =>
  period
    ? ([new Date(period.from).getTime(), new Date(period.to).getTime()] as const)
    : ([trafficOf(target, now).first, now.getTime() + 1] as const);

// What a filter asks of the operation, client and subgraphs a trace has, which its atom tells.
function atomMatching(target: TargetNode, filter: TracesFilterInput | null | undefined) {
  const url = `https://${hostOf(target)}${sent.route}`;
  const everywhere =
    within(filter?.httpMethods, sent.method) &&
    within(filter?.httpStatusCodes, sent.status) &&
    within(filter?.httpRoutes, sent.route) &&
    within(filter?.httpHosts, hostOf(target)) &&
    within(filter?.httpUrls, url);
  return (atom: Atom) =>
    everywhere &&
    within(filter?.operationNames, atom.operation.name) &&
    within(filter?.clientNames, atom.client) &&
    within(filter?.operationTypes, typeOf[kindOf(atom.operation)]) &&
    (!filter?.subgraphNames?.length ||
      subgraphsOf(target, atom.operation).some(subgraph =>
        filter.subgraphNames!.includes(subgraph),
      ));
}

const failedOnly = (filter: TracesFilterInput | null | undefined) =>
  filter?.success?.length ? !filter.success.includes(true) : !!filter?.errorCodes?.length;

// Whether a filter asks something only the trace itself can tell.
const perTrace = (filter: TracesFilterInput | null | undefined) =>
  !!filter?.errorCodes?.length ||
  !!filter?.traceIds?.length ||
  filter?.duration?.min != null ||
  filter?.duration?.max != null;

/** The traces a filter can leave, so the rest are never made. */
function wantedBy(target: TargetNode, filter: TracesFilterInput | null | undefined): Wanted {
  const keep = atomMatching(target, filter);
  const failed = failedOnly(filter);
  return atom => (!keep(atom) ? 'none' : failed ? 'failed' : 'all');
}

function listed(target: TargetNode, now: Date, filter: TracesFilterInput | null | undefined) {
  const [from, to] = spanOf(target, now, filter?.period);
  return tracesOf(target, now).between(from, to, wantedBy(target, filter)).filter(matching(filter));
}

/** The values of one kind the traces have, the most frequent first. */
function ranked(traces: TraceList, read: (trace: TraceNode) => readonly string[]) {
  const counts = new Map<string, number>();
  for (const trace of traces) {
    for (const value of read(trace)) {
      if (value !== '') {
        counts.set(value, (counts.get(value) ?? 0) + 1);
      }
    }
  }
  return [...counts]
    .map(([value, count]) => ({ value, count }))
    .sort((a, b) => b.count - a.count || a.value.localeCompare(b.value));
}

// The API holds up to 1000 values of a kind. Nectar's world never has that many.
const values = (traces: TraceList, read: (trace: TraceNode) => readonly string[]) => ({
  values: ranked(traces, read).map(one => one.value),
  truncated: false,
});

const read = {
  operation: (trace: TraceNode) => [trace.atom.operation.name],
  client: (trace: TraceNode) => [trace.atom.client],
  subgraphs: (trace: TraceNode) => trace.subgraphs,
  errorCode: (trace: TraceNode) => [trace.errorCode],
  host: (trace: TraceNode) => [trace.host],
  method: () => [sent.method],
  route: () => [sent.route],
  status: () => [sent.status],
  url: (trace: TraceNode) => [urlOf(trace)],
};

const top =
  (key: keyof typeof read) =>
  (traces: TraceList, { top: most }: { top?: number | null }) =>
    ranked(traces, read[key]).slice(0, most ?? 5);

// The chart's bar lengths, in seconds. The API takes the one that gives nearest to 50 bars.
const steps = [60, 300, 3600, 14_400, 21_600, 86_400, 604_800, 2_592_000];

export const traceResolvers: Resolvers = {
  Target: {
    viewerCanAccessTraces: target => target.project.organization.data.tracing === true,
    trace: (target, { traceId }, { now }) => {
      guard(target);
      return tracesOf(target, now).byId(traceId) ?? null;
    },
    traces: (target, { first, after, filter, sort }, { now }) => {
      guard(target);
      const size = first ?? 50;
      const traces = tracesOf(target, now);
      const wanted = wantedBy(target, filter);
      const keep = matching(filter);
      const [from, to] = spanOf(target, now, filter?.period);
      const newestFirst = sort?.direction !== 'ASC';
      if (sort?.sort === 'DURATION') {
        if (newestFirst && !after) {
          return connection(traces.slowest(from, to, size + 1, keep, wanted), { first: size });
        }
        const up = newestFirst ? -1 : 1;
        const sorted = listed(target, now, filter).sort(
          (a, b) => up * (a.ms - b.ms) || b.at - a.at || a.id.localeCompare(b.id),
        );
        return connection(sorted, { first: size, after });
      }
      // Read from the hour of the trace the page comes after, and only as far as the page goes.
      const last = after ? traces.byId(after) : undefined;
      const hourOf = (at: number) => Math.floor(at / 3_600_000) * 3_600_000;
      const page: TraceNode[] = [];
      let passed = !last;
      for (const trace of traces.inOrder(
        last && !newestFirst ? Math.max(from, hourOf(last.at)) : from,
        last && newestFirst ? Math.min(to, hourOf(last.at) + 3_600_000) : to,
        newestFirst,
        wanted,
      )) {
        if (!passed) {
          passed = trace.id === last!.id;
        } else if (keep(trace)) {
          page.push(trace);
          if (page.length > size) {
            break;
          }
        }
      }
      return connection(last ? [last, ...page] : page, { first: size, after });
    },
    tracesStatusBreakdown: (target, { filter }, { now }) => {
      guard(target);
      const to = filter?.period ? new Date(filter.period.to).getTime() : now.getTime();
      const from = filter?.period ? new Date(filter.period.from).getTime() : to - 14 * day;
      const seconds = Math.floor((to - from) / 1000);
      const step =
        1000 *
        steps.reduce((best, one) =>
          Math.abs(Math.floor(seconds / one) - 50) < Math.abs(Math.floor(seconds / best) - 50)
            ? one
            : best,
        );
      const count = Math.max(0, Math.floor((to - from) / step));
      const origin = Math.floor(from / step) * step + step;
      const until = origin + count * step;
      const buckets = Array.from({ length: count }, (_, index) => ({
        timeBucketStart: new Date(origin + index * step).toISOString(),
        timeBucketEnd: new Date(origin + (index + 1) * step - 1000).toISOString(),
        okCountTotal: 0,
        errorCountTotal: 0,
        okCountFiltered: 0,
        errorCountFiltered: 0,
      }));
      const traces = tracesOf(target, now);
      const bucketAt = (at: number) => buckets[Math.floor((at - origin) / step)]!;
      // Bars of whole hours are counted from each hour's counts, without making a trace.
      const byHour = step >= 3_600_000;
      const counted = byHour && !perTrace(filter);
      if (byHour) {
        const keep = atomMatching(target, filter);
        const oks = within(filter?.success, true);
        const errors = within(filter?.success, false);
        traces.count(origin, until, (atom, hour, all, failed) => {
          const bucket = bucketAt(hour);
          bucket.okCountTotal += all - failed;
          bucket.errorCountTotal += failed;
          if (counted && keep(atom)) {
            bucket.okCountFiltered += oks ? all - failed : 0;
            bucket.errorCountFiltered += errors ? failed : 0;
          }
        });
      }
      if (!counted) {
        const keep = matching(filter);
        const wanted = byHour ? wantedBy(target, filter) : undefined;
        for (const trace of traces.between(origin, until, wanted)) {
          const bucket = bucketAt(trace.at);
          const left = keep(trace);
          if (trace.errorCode) {
            bucket.errorCountTotal += byHour ? 0 : 1;
            bucket.errorCountFiltered += left ? 1 : 0;
          } else {
            bucket.okCountTotal += byHour ? 0 : 1;
            bucket.okCountFiltered += left ? 1 : 0;
          }
        }
      }
      return buckets;
    },
    tracesFilterValues: (target, { period }, { now }) => {
      guard(target);
      const [from, to] = spanOf(target, now, period);
      const traces = tracesOf(target, now);
      // One stand-in for each atom carries how many traces it has, and only the failed are made.
      const counts = new Map<Atom, number>();
      traces.count(from, to, (atom, _hour, all) => counts.set(atom, (counts.get(atom) ?? 0) + all));
      const host = hostOf(target);
      const weighed = (read: (atom: Atom) => readonly string[]) => {
        const sums = new Map<string, number>();
        for (const [atom, count] of counts) {
          for (const value of read(atom)) {
            sums.set(value, (sums.get(value) ?? 0) + count);
          }
        }
        return {
          values: [...sums]
            .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
            .map(([value]) => value),
          truncated: false,
        };
      };
      const any = (value: string) => ({ values: counts.size > 0 ? [value] : [], truncated: false });
      return {
        operationNames: weighed(atom => [atom.operation.name]),
        clientNames: weighed(atom => [atom.client]),
        subgraphNames: weighed(atom => subgraphsOf(target, atom.operation)),
        errorCodes: values(
          traces.between(from, to, () => 'failed'),
          read.errorCode,
        ),
        httpHosts: any(host),
        httpMethods: any(sent.method),
        httpRoutes: any(sent.route),
        httpStatusCodes: any(sent.status),
        httpUrls: any(`https://${host}${sent.route}`),
      };
    },
    tracesFilterOptions: (target, { filter }, { now }) => {
      guard(target);
      return listed(target, now, filter);
    },
  },
  Trace: {
    id: trace => trace.id,
    timestamp: trace => new Date(trace.at).toISOString(),
    duration: trace => Math.round(trace.ms * 1_000_000),
    success: trace => trace.errorCode === '',
    operationName: trace => trace.atom.operation.name,
    operationHash: trace => trace.atom.hash,
    operationType: trace => typeOf[kindOf(trace.atom.operation)],
    clientName: trace => trace.atom.client,
    clientVersion: trace => trace.atom.version,
    httpHost: trace => trace.host,
    httpMethod: () => sent.method,
    httpRoute: () => sent.route,
    httpStatusCode: () => sent.status,
    httpUrl: urlOf,
    subgraphs: trace => [...trace.subgraphs],
    spans: trace => spansOf(trace, kindOf(trace.atom.operation)),
  },
  TracesFilterOptions: {
    operationName: top('operation'),
    clientName: top('client'),
    subgraphs: top('subgraphs'),
    errorCode: top('errorCode'),
    httpHost: top('host'),
    httpMethod: top('method'),
    httpRoute: top('route'),
    httpStatusCode: top('status'),
    httpUrl: top('url'),
    operationType: traces => ranked(traces, trace => [kindOf(trace.atom.operation)]),
    success: traces =>
      [true, false].map(value => ({
        value,
        count: traces.filter(trace => (trace.errorCode === '') === value).length,
      })),
  },
};
