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

const stride = 0x6d2b79f5;

/** Numbers from 0 to 1 that are the same on every load for the same seed, after some were drawn. */
function random(seed: number, drawn = 0): () => number {
  let state = (seed + Math.imul(drawn, stride)) | 0;
  return () => {
    state = (state + stride) | 0;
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

/** Which of an atom's traces a read wants: all of them, the ones that failed, or none. */
export type Wanted = (atom: Atom) => 'all' | 'failed' | 'none';

export type Traces = {
  /** The traces that started between two moments, in no order. */
  between(from: number, to: number, wanted?: Wanted): TraceNode[];
  /**
   * The traces that started between two moments an hour at a time, the newest hour first or the
   * oldest, each hour in that order too. Made as they are read, so a page costs a page.
   */
  inOrder(from: number, to: number, newestFirst: boolean, wanted?: Wanted): Iterable<TraceNode>;
  /**
   * How many traces each atom has in each hour between two moments, and how many of them failed,
   * without making the traces.
   */
  count(
    from: number,
    to: number,
    each: (atom: Atom, hour: number, traces: number, failed: number) => void,
  ): void;
  /** The slowest traces between two moments, the slowest first. */
  slowest(
    from: number,
    to: number,
    most: number,
    keep: (trace: TraceNode) => boolean,
    wanted?: Wanted,
  ): TraceNode[];
  byId(id: string): TraceNode | undefined;
};

const sampled = new WeakMap<TargetNode, Map<number, Traces>>();

const everyTrace: Wanted = () => 'all';

// What one trace is made from, before it is given its ID.
type Drawn = {
  atom: Atom;
  hourNumber: number;
  at: number;
  ms: number;
  failed: boolean;
  lead: number;
  middle: number;
  tail: number;
  draw: number;
};

/**
 * A target's traces: a sample of the requests its usage counts, so the two always agree. An hour's
 * traces depend only on that hour's counts, so they are the same whenever they are worked out.
 * Nothing is held but each hour's counts: a year of a busy target is millions of traces.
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
  const { atoms } = traffic;
  const key = `${project.organization.data.slug}/${project.data.slug}/${target.data.slug}`;
  const host = hostOf(target);
  const end = now.getTime();
  // For each hour, by atom: the seed its traces are drawn from, how many there are, how many failed.
  const tallies = new Map<number, Uint32Array>();

  function tallyOf(index: number): Uint32Array {
    let tally = tallies.get(index);
    if (!tally) {
      tally = new Uint32Array(atoms.length * 3);
      const start = traffic.first + index * hour;
      for (const [position, atom] of atoms.entries()) {
        const { requests, failures } = traffic.inHour(atom, index);
        if (requests === 0) {
          continue;
        }
        const seed = hash(`${key}|${atom.hash}|${atom.client}@${atom.version}|${start}`);
        const next = random(seed);
        const count = Math.floor(requests * traced + next());
        tally[position * 3] = seed;
        tally[position * 3 + 1] = count;
        tally[position * 3 + 2] = Math.min(count, Math.floor(failures * traced + next()));
      }
      tallies.set(index, tally);
    }
    return tally;
  }

  const drawn = {} as Drawn;

  // Draws an hour's traces one after the other into the same object, which `see` may not keep.
  function draw(index: number, wanted: Wanted, see: (trace: Drawn) => void): void {
    const tally = tallyOf(index);
    const start = traffic.first + index * hour;
    drawn.hourNumber = start / hour;
    for (const [position, atom] of atoms.entries()) {
      const count = tally[position * 3 + 1]!;
      const failed = tally[position * 3 + 2]!;
      const want = count === 0 ? 'none' : wanted(atom);
      // The traces that failed are an atom's first ones.
      const most = want === 'all' ? count : want === 'failed' ? failed : 0;
      if (most === 0) {
        continue;
      }
      const usual = traffic.inHour(atom, index).usual;
      const next = random(tally[position * 3]!, 2);
      drawn.atom = atom;
      for (let nth = 0; nth < most; nth++) {
        drawn.at = start + Math.floor(next() * hour);
        const bell = Math.sqrt(-2 * Math.log(1 - next())) * Math.cos(2 * Math.PI * next());
        drawn.lead = Math.floor(next() * 4_294_967_296);
        drawn.middle = Math.floor(next() * 4_294_967_296);
        drawn.tail = Math.floor(next() * 4_294_967_296);
        drawn.draw = next();
        if (drawn.at > end) {
          continue;
        }
        drawn.ms = Math.max(0.2, Math.round(usual * Math.exp(scatter * bell) * 1000) / 1000);
        drawn.failed = nth < failed;
        see(drawn);
      }
    }
  }

  function make({ atom, hourNumber, at, ms, failed, lead, middle, tail, draw }: Drawn): TraceNode {
    const subgraphs = subgraphsOf(target, atom.operation);
    return {
      id:
        hex(lead, 8) +
        hex((hourNumber ^ scramble(lead)) & 0xffffff, 6) +
        hex(middle, 8) +
        hex(tail, 8) +
        hex((middle ^ tail) & 0xff, 2),
      target,
      atom,
      at,
      ms,
      errorCode: failed ? errorCodeOf(atom, subgraphs, draw) : '',
      subgraphs,
      host,
      seed: tail,
    };
  }

  // The hours two moments reach into, when there is anything to find in them.
  const hoursOf = (from: number, to: number): [first: number, last: number] =>
    traced === 0 || to <= from
      ? [0, -1]
      : [
          Math.max(0, Math.floor((from - traffic.first) / hour)),
          Math.min(traffic.hours - 1, Math.floor((to - 1 - traffic.first) / hour)),
        ];

  function inHour(index: number, from: number, to: number, wanted: Wanted): TraceNode[] {
    const found: TraceNode[] = [];
    draw(index, wanted, trace => {
      if (trace.at >= from && trace.at < to) {
        found.push(make(trace));
      }
    });
    return found;
  }

  const traces: Traces = {
    between(from, to, wanted = everyTrace) {
      const [first, last] = hoursOf(from, to);
      const found: TraceNode[] = [];
      for (let index = first; index <= last; index++) {
        found.push(...inHour(index, from, to, wanted));
      }
      return found;
    },
    *inOrder(from, to, newestFirst, wanted = everyTrace) {
      const [first, last] = hoursOf(from, to);
      const up = newestFirst ? -1 : 1;
      for (let index = newestFirst ? last : first; index >= first && index <= last; index += up) {
        yield* inHour(index, from, to, wanted).sort(
          (a, b) => up * (a.at - b.at) || a.id.localeCompare(b.id),
        );
      }
    },
    count(from, to, each) {
      const [first, last] = hoursOf(from, to);
      for (let index = first; index <= last; index++) {
        const start = traffic.first + index * hour;
        if (start >= from && start + hour <= Math.min(to, end)) {
          const tally = tallyOf(index);
          for (const [position, atom] of atoms.entries()) {
            if (tally[position * 3 + 1]! > 0) {
              each(atom, start, tally[position * 3 + 1]!, tally[position * 3 + 2]!);
            }
          }
          continue;
        }
        // An hour the span or now cuts through is counted trace by trace.
        const inside = new Map<Atom, [traces: number, failed: number]>();
        draw(index, everyTrace, trace => {
          if (trace.at >= from && trace.at < to) {
            const counted = inside.get(trace.atom) ?? [0, 0];
            counted[0]++;
            counted[1] += trace.failed ? 1 : 0;
            inside.set(trace.atom, counted);
          }
        });
        for (const [atom, [count, failed]] of inside) {
          each(atom, start, count, failed);
        }
      }
    },
    slowest(from, to, most, keep, wanted = everyTrace) {
      const [first, last] = hoursOf(from, to);
      const found: TraceNode[] = [];
      const slower = (a: TraceNode, b: TraceNode) =>
        b.ms - a.ms || b.at - a.at || a.id.localeCompare(b.id);
      for (let index = last; index >= first; index--) {
        draw(index, wanted, trace => {
          if (
            trace.at < from ||
            trace.at >= to ||
            (found.length >= most && trace.ms < found.at(-1)!.ms)
          ) {
            return;
          }
          const node = make(trace);
          if (keep(node)) {
            found.push(node);
            found.sort(slower);
            found.length = Math.min(found.length, most);
          }
        });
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
      if (index < 0 || index >= traffic.hours) {
        return undefined;
      }
      let found: TraceNode | undefined;
      draw(index, everyTrace, trace => {
        // The ID starts with the first number drawn for it.
        if (!found && trace.lead === lead) {
          const node = make(trace);
          found = node.id === id ? node : undefined;
        }
      });
      return found;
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
