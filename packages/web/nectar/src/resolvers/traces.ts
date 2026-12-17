import type { Resolvers, TracesFilterInput } from '../__generated__/types';
import { connection } from '../answer/connection';
import { sent, spansOf, tracesOf, type TraceList, type TraceNode } from '../world/traces';
import { trafficOf } from '../world/traffic';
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

function listed(target: TargetNode, now: Date, filter: TracesFilterInput | null | undefined) {
  const [from, to] = spanOf(target, now, filter?.period);
  return tracesOf(target, now).between(from, to).filter(matching(filter));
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
      const up = sort?.direction === 'ASC' ? 1 : -1;
      const by =
        sort?.sort === 'DURATION' ? (trace: TraceNode) => trace.ms : (trace: TraceNode) => trace.at;
      const sorted = listed(target, now, filter).sort(
        (a, b) => up * (by(a) - by(b)) || b.at - a.at || a.id.localeCompare(b.id),
      );
      return connection(sorted, { first: first ?? 50, after });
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
      const buckets = Array.from({ length: count }, (_, index) => ({
        timeBucketStart: new Date(origin + index * step).toISOString(),
        timeBucketEnd: new Date(origin + (index + 1) * step - 1000).toISOString(),
        okCountTotal: 0,
        errorCountTotal: 0,
        okCountFiltered: 0,
        errorCountFiltered: 0,
      }));
      const keep = matching(filter);
      for (const trace of tracesOf(target, now).between(origin, origin + count * step)) {
        const bucket = buckets[Math.floor((trace.at - origin) / step)]!;
        const left = keep(trace);
        if (trace.errorCode) {
          bucket.errorCountTotal++;
          bucket.errorCountFiltered += left ? 1 : 0;
        } else {
          bucket.okCountTotal++;
          bucket.okCountFiltered += left ? 1 : 0;
        }
      }
      return buckets;
    },
    tracesFilterValues: (target, { period }, { now }) => {
      guard(target);
      const traces = listed(target, now, { period });
      return {
        operationNames: values(traces, read.operation),
        clientNames: values(traces, read.client),
        subgraphNames: values(traces, read.subgraphs),
        errorCodes: values(traces, read.errorCode),
        httpHosts: values(traces, read.host),
        httpMethods: values(traces, read.method),
        httpRoutes: values(traces, read.route),
        httpStatusCodes: values(traces, read.status),
        httpUrls: values(traces, read.url),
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
