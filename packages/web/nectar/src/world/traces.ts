import { Kind, parse } from 'graphql';
import { coordinatesOf, servedSchema } from './history';
import { hash } from './ids';
import { scatter, trafficOf, type Atom } from './traffic';
import type { Operation } from './types';
import type { TargetNode } from './world';

const hour = 3_600_000;

/** One request the gateway traced. */
export type TraceNode = {
  id: string;
  target: TargetNode;
  atom: Atom;
  /** When it started, in ms. */
  at: number;
  /** How long it took, in ms, to the microsecond. */
  ms: number;
  /** The GraphQL error it ended with. Empty when nothing went wrong. */
  errorCode: string;
  /** Every subgraph it called, in the order they were first called. */
  subgraphs: readonly string[];
  host: string;
  /** What its spans are laid out from. */
  seed: number;
};

export type TraceList = readonly TraceNode[];

/** Every trace was sent the same way. */
export const sent = { method: 'POST', route: '/graphql', status: '200' };

/** Numbers from 0 to 1 that are the same on every load for the same seed. */
function random(seed: number): () => number {
  let state = seed;
  return () => {
    state = (state + 0x6d2b79f5) | 0;
    let mixed = Math.imul(state ^ (state >>> 15), 1 | state);
    mixed = (mixed + Math.imul(mixed ^ (mixed >>> 7), 61 | mixed)) ^ mixed;
    return ((mixed ^ (mixed >>> 14)) >>> 0) / 4_294_967_296;
  };
}

const hex = (value: number, length: number) => value.toString(16).padStart(length, '0');

// A trace ID carries the hour it was sampled in, scrambled, so one trace is found without
// sampling the target's whole history again.
const scramble = (lead: number) => Math.imul(lead, 0x9e3779b1) >>> 8;

const owners = new WeakMap<TargetNode, Map<string, string>>();
const called = new WeakMap<TargetNode, Map<Operation, readonly string[]>>();

/** Which subgraph answers each field: the first one that defines it and does not mark it external. */
function ownersOf(target: TargetNode): Map<string, string> {
  let found = owners.get(target);
  if (!found) {
    found = new Map();
    const schema = target.project.data.schema;
    for (const service of schema && 'services' in schema ? schema.services : []) {
      for (const definition of parse(service.sdl).definitions) {
        if (
          definition.kind !== Kind.OBJECT_TYPE_DEFINITION &&
          definition.kind !== Kind.OBJECT_TYPE_EXTENSION
        ) {
          continue;
        }
        for (const field of definition.fields ?? []) {
          const coordinate = `${definition.name.value}.${field.name.value}`;
          const external = field.directives?.some(one => one.name.value === 'external');
          if (!external && !found.has(coordinate)) {
            found.set(coordinate, service.name);
          }
        }
      }
    }
    owners.set(target, found);
  }
  return found;
}

/** The subgraphs an operation is answered by. None in a project with one schema. */
export function subgraphsOf(target: TargetNode, operation: Operation): readonly string[] {
  let known = called.get(target);
  if (!known) {
    known = new Map();
    called.set(target, known);
  }
  let subgraphs = known.get(operation);
  if (!subgraphs) {
    const owned = ownersOf(target);
    const schema = owned.size > 0 ? servedSchema(target) : undefined;
    subgraphs = schema
      ? [
          ...new Set(
            [...coordinatesOf(schema, operation)].flatMap(
              coordinate => owned.get(coordinate) ?? [],
            ),
          ),
        ]
      : [];
    known.set(operation, subgraphs);
  }
  return subgraphs;
}

export const hostOf = (target: TargetNode) =>
  target.data.slug === 'production' ? 'api.example.com' : `${target.data.slug}.api.example.com`;

function errorCodeOf(atom: Atom, subgraphs: readonly string[], draw: number): string {
  if (draw < 0.15) {
    return 'UNAUTHENTICATED';
  }
  if (draw < 0.3 && atom.operation.document.trimStart().startsWith('mutation')) {
    return 'BAD_USER_INPUT';
  }
  return subgraphs.length > 0 ? 'DOWNSTREAM_SERVICE_ERROR' : 'INTERNAL_SERVER_ERROR';
}

export type Traces = {
  /** The traces that started between two moments, in no order. */
  between(from: number, to: number): TraceNode[];
  byId(id: string): TraceNode | undefined;
};

const sampled = new WeakMap<TargetNode, Map<number, Traces>>();

// A month of hours is held at once, which is more than a page asks about.
const hoursHeld = 24 * 31;

/**
 * A target's traces: a sample of the requests its usage counts, so the two always agree. An hour's
 * traces depend only on that hour's counts, so they are the same whenever they are worked out.
 */
export function tracesOf(target: TargetNode, now: Date): Traces {
  let held = sampled.get(target);
  if (!held) {
    held = new Map();
    sampled.set(target, held);
  }
  const made = held.get(now.getTime());
  if (made) {
    return made;
  }
  const project = target.project;
  const traced = project.organization.data.tracing ? (project.data.traffic?.traced ?? 0) : 0;
  const traffic = trafficOf(target, now);
  const key = `${project.organization.data.slug}/${project.data.slug}/${target.data.slug}`;
  const host = hostOf(target);
  const end = now.getTime();
  const byHour = new Map<number, TraceNode[]>();

  function inHour(index: number): TraceNode[] {
    const known = byHour.get(index);
    if (known) {
      return known;
    }
    const into: TraceNode[] = [];
    const start = traffic.first + index * hour;
    const hourNumber = start / hour;
    for (const atom of traffic.atoms) {
      const { requests, failures, usual } = traffic.inHour(atom, index);
      if (requests === 0) {
        continue;
      }
      const next = random(hash(`${key}|${atom.hash}|${atom.client}@${atom.version}|${start}`));
      const count = Math.floor(requests * traced + next());
      const failed = Math.min(count, Math.floor(failures * traced + next()));
      const subgraphs = subgraphsOf(target, atom.operation);
      for (let nth = 0; nth < count; nth++) {
        const at = start + Math.floor(next() * hour);
        const bell = Math.sqrt(-2 * Math.log(1 - next())) * Math.cos(2 * Math.PI * next());
        const lead = Math.floor(next() * 4_294_967_296);
        const middle = Math.floor(next() * 4_294_967_296);
        const tail = Math.floor(next() * 4_294_967_296);
        const draw = next();
        if (at > end) {
          continue;
        }
        into.push({
          id:
            hex(lead, 8) +
            hex((hourNumber ^ scramble(lead)) & 0xffffff, 6) +
            hex(middle, 8) +
            hex(tail, 8) +
            hex((middle ^ tail) & 0xff, 2),
          target,
          atom,
          at,
          ms: Math.max(0.2, Math.round(usual * Math.exp(scatter * bell) * 1000) / 1000),
          errorCode: nth < failed ? errorCodeOf(atom, subgraphs, draw) : '',
          subgraphs,
          host,
          seed: tail,
        });
      }
    }
    if (byHour.size >= hoursHeld) {
      byHour.clear();
    }
    byHour.set(index, into);
    return into;
  }

  const traces: Traces = {
    between(from, to) {
      const found: TraceNode[] = [];
      if (traced === 0 || to <= from) {
        return found;
      }
      const first = Math.max(0, Math.floor((from - traffic.first) / hour));
      const last = Math.min(traffic.hours - 1, Math.floor((to - traffic.first) / hour));
      for (let index = first; index <= last; index++) {
        for (const trace of inHour(index)) {
          if (trace.at >= from && trace.at < to) {
            found.push(trace);
          }
        }
      }
      return found;
    },
    byId(id) {
      const lead = Number.parseInt(id.slice(0, 8), 16);
      const code = Number.parseInt(id.slice(8, 14), 16);
      if (traced === 0 || Number.isNaN(lead) || Number.isNaN(code)) {
        return undefined;
      }
      const index = ((code ^ scramble(lead)) & 0xffffff) - traffic.first / hour;
      return index >= 0 && index < traffic.hours
        ? inHour(index).find(trace => trace.id === id)
        : undefined;
    },
  };
  held.set(now.getTime(), traces);
  return traces;
}

export type SpanData = {
  id: string;
  traceId: string;
  parentId: string | null;
  name: string;
  startTime: string;
  endTime: string;
  /** In nanoseconds, as the API gives it. */
  duration: number;
  events: Array<{ name: string; date: string; attributes: Record<string, string> }>;
  resourceAttributes: Record<string, unknown>;
  spanAttributes: Record<string, unknown>;
};

const messages: Record<string, (subgraph: string) => string> = {
  UNAUTHENTICATED: () => 'The request has no valid session.',
  BAD_USER_INPUT: () => 'A variable has a value its type does not accept.',
  DOWNSTREAM_SERVICE_ERROR: subgraph => `The request to ${subgraph} was aborted.`,
  INTERNAL_SERVER_ERROR: () => 'Unexpected error.',
};

/**
 * What happened inside a trace, as the gateway reports it: the request, the steps of running the
 * operation, and a call to each subgraph. The first subgraph is called alone, the rest together
 * once it has answered.
 */
export function spansOf(trace: TraceNode, kind: string): SpanData[] {
  const next = random(trace.seed);
  const total = Math.round(trace.ms * 1000);
  const operation = trace.atom.operation;
  // A time in the trace, in microseconds from its start.
  const stamp = (micros: number) =>
    new Date(trace.at + Math.floor(micros / 1000)).toISOString().slice(0, -1) +
    `${String(micros % 1000).padStart(3, '0')}000Z`;
  const resource = {
    'service.name': 'gateway',
    'telemetry.sdk.language': 'nodejs',
    'telemetry.sdk.name': 'opentelemetry',
  };
  const spans: SpanData[] = [];
  const add = (
    parent: SpanData | null,
    name: string,
    from: number,
    to: number,
    attributes: Record<string, unknown> = {},
  ): SpanData => {
    const start = Math.round(from);
    const stop = Math.max(start, Math.round(to));
    const spot = `${trace.id}|${spans.length}`;
    const span: SpanData = {
      id: hex(hash(spot, 1), 8) + hex(hash(spot, 2), 8),
      traceId: trace.id,
      parentId: parent?.id ?? null,
      name,
      startTime: stamp(start),
      endTime: stamp(stop),
      duration: (stop - start) * 1000,
      events: [],
      resourceAttributes: resource,
      spanAttributes: attributes,
    };
    spans.push(span);
    return span;
  };
  const fail = (span: SpanData, at: number, type: string, subgraph = '') => {
    span.events.push({
      name: 'exception',
      date: stamp(Math.round(at)),
      attributes: {
        'exception.type': type,
        'exception.message': (messages[trace.errorCode] ?? messages.INTERNAL_SERVER_ERROR!)(
          subgraph,
        ),
        'exception.stacktrace': `${type}: ${trace.errorCode}\n    at execute (gateway/executor.js:402:9)`,
      },
    });
  };

  const root = add(null, `${sent.method} ${sent.route}`, 0, total, {
    'http.method': sent.method,
    'http.host': trace.host,
    'http.route': sent.route,
    'http.url': `https://${trace.host}${sent.route}`,
    'http.status_code': sent.status,
    'graphql.operation.name': operation.name,
    'graphql.operation.type': kind,
    'graphql.document': operation.document.trim(),
    'hive.graphql.operation.hash': trace.atom.hash,
    'hive.graphql.error.count': trace.errorCode ? 1 : 0,
    'hive.graphql.error.codes': trace.errorCode ? [trace.errorCode] : [],
    'hive.client.name': trace.atom.client,
    'hive.client.version': trace.atom.version,
  });
  const part = total / 100;
  const running = add(root, 'graphql.operation', part, total - part / 2);
  add(running, 'graphql.parse', part, 2 * part);
  add(running, 'graphql.validate', 2 * part, 4 * part);
  add(running, 'graphql.context', 4 * part, 6 * part);
  const from = 6 * part;
  const to = total - part;
  const executing = add(running, 'graphql.execute', from, to);

  const call = (subgraph: string, start: number, stop: number) => {
    const span = add(executing, 'subgraph.execute', start, stop, {
      'hive.gateway.upstream.subgraph.name': subgraph,
    });
    const inset = (stop - start) / 50;
    add(span, 'http.fetch', start + inset, stop - inset, {
      'http.method': 'POST',
      'http.url': `https://${subgraph}.internal.example.com/graphql`,
      'hive.gateway.upstream.subgraph.name': subgraph,
    });
    return span;
  };
  const [first, ...rest] = trace.subgraphs;
  const downstream = trace.errorCode === 'DOWNSTREAM_SERVICE_ERROR';
  if (first === undefined) {
    if (trace.errorCode) {
      fail(executing, to, 'GraphQLError');
    }
    return spans;
  }
  const inside = to - from - part;
  const alone = rest.length === 0 ? inside : inside * (0.3 + 0.25 * next());
  const firstCall = call(first, from + part / 2, from + part / 2 + alone);
  const then = from + part / 2 + alone + part / 4;
  const slowest = Math.floor(next() * rest.length);
  const calls = rest.map((subgraph, index) =>
    call(
      subgraph,
      then,
      index === slowest ? to - part / 2 : then + (to - then) * (0.25 + 0.6 * next()),
    ),
  );
  if (downstream) {
    fail(calls[slowest] ?? firstCall, to - part / 2, 'AbortError', rest[slowest] ?? first);
  } else if (trace.errorCode) {
    fail(executing, to, 'GraphQLError');
  }
  return spans;
}
