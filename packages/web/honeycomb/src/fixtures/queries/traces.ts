import type { FactEntry } from '@graphql-hive/honeycomb-primitives';
import { graphql } from '../__generated__';
import type { TraceQuery, TracesFilterInput, TracesQuery } from '../__generated__/graphql';
import type { SpanAttribute } from '../../components/blocks/traces/span-attributes';
import type { TraceErrorProps } from '../../components/blocks/traces/trace-error';
import type { TraceSpan, TraceSpanColor } from '../../components/blocks/traces/trace-timeline';
import type { TimeSeriesSeriesProps } from '../../components/data/time-series/time-series';
import {
  traceErrorAt,
  traceFacts,
  traceGateway,
  traceLede,
  traceNoName,
  traceSpanFacts,
  traceTitle,
} from '../trace-pages';
import {
  traceDuration,
  tracesChartLabel,
  tracesCount,
  tracesFixedOptions,
  tracesListFilters,
  tracesOptionsOf,
  tracesSeriesNames,
  traceWhen,
  type TraceRow,
  type TracesFilters,
  type TracesListFilter,
} from '../traces';
import { dateOf, timeOf } from './format';

/** Whether the organization has tracing, asked apart because every other trace field refuses without it. */
export const TracesAccessDocument = graphql(`
  query TracesAccess($target: TargetReferenceInput!) {
    target(reference: $target) {
      id
      viewerCanAccessTraces
    }
  }
`);

/** The latest traces the filters leave, the chart's counts and what the filters can pick from. */
export const TracesDocument = graphql(`
  query Traces(
    $target: TargetReferenceInput!
    $filter: TracesFilterInput
    $period: DateRangeInput!
    $first: Int!
  ) {
    target(reference: $target) {
      id
      ever: traces(first: 1) {
        edges {
          node {
            id
          }
        }
      }
      traces(first: $first, filter: $filter, sort: { sort: TIMESTAMP, direction: DESC }) {
        edges {
          node {
            id
            timestamp
            duration
            success
            operationName
            operationType
            clientName
            subgraphs
            httpMethod
            httpStatusCode
          }
        }
        pageInfo {
          hasNextPage
        }
      }
      tracesStatusBreakdown(filter: $filter) {
        timeBucketStart
        timeBucketEnd
        okCountTotal
        errorCountTotal
        okCountFiltered
        errorCountFiltered
      }
      tracesFilterValues(period: $period) {
        operationNames {
          values
        }
        clientNames {
          values
        }
        subgraphNames {
          values
        }
        errorCodes {
          values
        }
        httpStatusCodes {
          values
        }
        httpMethods {
          values
        }
      }
    }
  }
`);

/** The first trace of a kind, for a scene that names none. */
export const TraceSceneDocument = graphql(`
  query TraceScene(
    $target: TargetReferenceInput!
    $filter: TracesFilterInput
    $sort: TracesSortInput
  ) {
    target(reference: $target) {
      id
      traces(first: 1, filter: $filter, sort: $sort) {
        edges {
          node {
            id
          }
        }
      }
    }
  }
`);

/** One trace with every span. */
export const TraceDocument = graphql(`
  query Trace($target: TargetReferenceInput!, $id: ID!) {
    target(reference: $target) {
      id
      trace(traceId: $id) {
        id
        timestamp
        duration
        success
        operationName
        operationHash
        operationType
        clientName
        clientVersion
        httpMethod
        httpRoute
        httpStatusCode
        subgraphs
        spans {
          id
          parentId
          name
          startTime
          duration
          events {
            name
            date
            attributes
          }
          resourceAttributes
          spanAttributes
        }
      }
    }
  }
`);

const nanos = 1_000_000;
const typeNames = { QUERY: 'query', MUTATION: 'mutation', SUBSCRIPTION: 'subscription' } as const;
const typeInputs = { query: 'QUERY', mutation: 'MUTATION', unknown: null } as const;

const some = <Value>(values: readonly Value[]) => (values.length > 0 ? [...values] : undefined);
const typed = (value: string) => (value.trim() === '' ? undefined : [value.trim()]);

/** The page's filters as the API takes them. A typed host, route or URL has to be the whole of it. */
export const toTracesFilter = (
  filters: TracesFilters,
  period: { from: string; to: string },
): TracesFilterInput => ({
  period,
  operationNames: some(filters.operation),
  clientNames: some(filters.client),
  subgraphNames: some(filters.subgraph),
  success: some(filters.status.map(status => status === 'ok')),
  operationTypes: some(
    filters.type.flatMap(type =>
      type in typeInputs ? [typeInputs[type as keyof typeof typeInputs]] : [],
    ),
  ),
  errorCodes: some(filters.errorCode),
  httpStatusCodes: some(filters.httpStatus),
  httpMethods: some(filters.httpMethod),
  httpHosts: typed(filters.host),
  httpRoutes: typed(filters.route),
  httpUrls: typed(filters.url),
  duration:
    filters.min === undefined && filters.max === undefined
      ? undefined
      : { min: filters.min, max: filters.max },
  traceIds: some(filters.ids.map(id => id.trim()).filter(Boolean)),
});

type Listed = NonNullable<TracesQuery['target']>;

/** The rows of Traces, newest first. */
export const toTraceRows = (target: Listed | null | undefined): TraceRow[] =>
  (target?.traces.edges ?? []).map(({ node }) => ({
    id: node.id,
    ok: node.success,
    type:
      node.operationType === 'QUERY'
        ? 'query'
        : node.operationType === 'MUTATION'
          ? 'mutation'
          : 'unknown',
    operation: node.operationName ?? '',
    client: node.clientName ?? '',
    subgraphs: [...(node.subgraphs ?? [])],
    method: node.httpMethod ?? '',
    status: Number(node.httpStatusCode ?? 0),
    duration: node.duration / nanos,
    when: traceWhen(node.timestamp),
  }));

const valuesOf = {
  operation: 'operationNames',
  client: 'clientNames',
  subgraph: 'subgraphNames',
  errorCode: 'errorCodes',
  httpStatus: 'httpStatusCodes',
  httpMethod: 'httpMethods',
} as const;

/** What each list filter picks from: the values the range's traces have. */
export const toTracesOptions = (target: Listed | null | undefined) =>
  Object.fromEntries(
    tracesListFilters.map(key => [
      key,
      tracesOptionsOf(
        key,
        key === 'status' || key === 'type'
          ? tracesFixedOptions[key]
          : [...(target?.tracesFilterValues[valuesOf[key]].values ?? [])].sort(),
      ),
    ]),
  ) as Record<TracesListFilter, { value: string; label: string }[]>;

/** How many traces the range has, with errors and after the filters. */
export function toTracesCounts(target: Listed | null | undefined) {
  const buckets = target?.tracesStatusBreakdown ?? [];
  const sum = (read: (bucket: (typeof buckets)[number]) => number) =>
    buckets.reduce((total, bucket) => total + read(bucket), 0);
  return {
    ever: (target?.traces.edges.length ?? 0) > 0 || (target?.ever.edges.length ?? 0) > 0,
    total: sum(bucket => bucket.okCountTotal + bucket.errorCountTotal),
    failed: sum(bucket => bucket.errorCountTotal),
    left: sum(bucket => bucket.okCountFiltered + bucket.errorCountFiltered),
  };
}

// The smallest round ceiling over `max` that splits into four even steps.
const ceiling = (max: number) => {
  const rough = Math.max(max, 4) / 4;
  const power = 10 ** Math.floor(Math.log10(rough));
  const step = [1, 2, 2.5, 5, 10].map(times => times * power).find(size => size >= rough)!;
  return { yMax: step * 4, step };
};

/** The Traces over time chart: each bar's traces, the ones with errors on top. */
export function toTracesChart(
  target: Listed | null | undefined,
  filtered: boolean,
): { chart: TimeSeriesSeriesProps; minutesPerBar: number } | undefined {
  const buckets = target?.tracesStatusBreakdown ?? [];
  if (buckets.length === 0) {
    return undefined;
  }
  const starts = buckets.map(bucket => new Date(bucket.timeBucketStart).getTime());
  const from = starts[0]!;
  const step = starts.length > 1 ? starts[1]! - from : 3_600_000;
  const to = from + step * buckets.length;
  const { yMax, step: tick } = ceiling(
    Math.max(...buckets.map(bucket => bucket.okCountTotal + bucket.errorCountTotal)),
  );
  const short = to - from <= 2 * 86_400_000;
  const ticks = Math.min(7, buckets.length);
  return {
    minutesPerBar: step / 60_000,
    chart: {
      label: tracesChartLabel(
        dateOf(new Date(from).toISOString()),
        dateOf(new Date(to).toISOString()),
      ),
      kind: 'bars',
      stacked: true,
      series: [
        {
          label: tracesSeriesNames.ok,
          color: 1,
          values: buckets.map(bucket => bucket.okCountFiltered),
        },
        {
          label: tracesSeriesNames.error,
          color: 'danger',
          values: buckets.map(bucket => bucket.errorCountFiltered),
        },
        ...(filtered
          ? [
              {
                label: tracesSeriesNames.out,
                color: 'track' as const,
                values: buckets.map(
                  bucket =>
                    bucket.okCountTotal +
                    bucket.errorCountTotal -
                    bucket.okCountFiltered -
                    bucket.errorCountFiltered,
                ),
              },
            ]
          : []),
      ],
      yMax,
      yTicks: Array.from({ length: 5 }, (_, index) => ({
        at: index / 4,
        label: tracesCount(index * tick),
      })),
      xTicks: Array.from({ length: ticks }, (_, index) => {
        const moment = new Date(from + ((to - from) * index) / ticks).toISOString();
        return { at: index / ticks, label: short ? timeOf(moment) : dateOf(moment) };
      }),
      formatPoint: index => {
        const moment = new Date(from + index * step).toISOString();
        return `${dateOf(moment)}, ${timeOf(moment)}`;
      },
      formatValue: tracesCount,
    },
  };
}

type Asked = NonNullable<NonNullable<TraceQuery['target']>['trace']>;
type Attributes = Record<string, unknown>;

type Flat = {
  id: string;
  name: string;
  depth: number;
  parent?: Flat;
  under: Flat[];
  subgraph?: string;
  /** In ms from the start of the trace. */
  start: number;
  ms: number;
  errorAt?: number;
  attributes: Attributes;
  resource: Attributes;
};

// A span's times are written to the nanosecond, which a Date drops: the rest is read apart.
const millis = (stamp: string) =>
  new Date(`${stamp.slice(0, 23)}Z`).getTime() + Number(`0.${stamp.slice(23, -1) || '0'}`);

const text = (value: unknown) =>
  typeof value === 'string' ? value : value == null ? '' : JSON.stringify(value);
const subgraphKey = 'hive.gateway.upstream.subgraph.name';

// A document is sent as it was written in its file, so the lines after the first carry its indent.
const dedent = (document: string) => {
  const [first = '', ...rest] = document.split('\n');
  const indent = Math.min(
    ...rest.filter(line => line.trim() !== '').map(line => line.length - line.trimStart().length),
  );
  return [first, ...rest.map(line => line.slice(Number.isFinite(indent) ? indent : 0))].join('\n');
};

/** One trace as its page reads it, with its spans in the order the timeline draws them. */
export function toTracePage(trace: Asked) {
  const began = Math.min(...trace.spans.map(span => millis(span.startTime)));
  const ms = trace.duration / nanos;
  const errors: (TraceErrorProps & { id: string })[] = [];
  const flats: Flat[] = [];
  const walk = (parentId: string | null, depth: number, parent?: Flat) => {
    const children = trace.spans
      .filter(span => (span.parentId ?? null) === parentId)
      .sort((a, b) => millis(a.startTime) - millis(b.startTime));
    for (const span of children) {
      const attributes = span.spanAttributes as Attributes;
      const subgraph = text(attributes[subgraphKey]) || parent?.subgraph;
      const thrown = span.events.find(event => event.name === 'exception');
      const errorAt = thrown ? millis(thrown.date) - began : undefined;
      const flat: Flat = {
        id: span.id,
        name: span.name,
        depth,
        parent,
        under: [],
        subgraph,
        start: millis(span.startTime) - began,
        ms: span.duration / nanos,
        errorAt,
        attributes,
        resource: span.resourceAttributes as Attributes,
      };
      if (thrown && errorAt !== undefined) {
        const told = thrown.attributes as Attributes;
        errors.push({
          id: span.id,
          type: text(told['exception.type']),
          subgraph,
          at: traceErrorAt(traceDuration(Math.round(errorAt))),
          message: text(told['exception.message']),
          stack: text(told['exception.stacktrace']).split('\n').filter(Boolean),
        });
      }
      parent?.under.push(flat);
      flats.push(flat);
      walk(span.id, depth + 1, flat);
    }
  };
  walk(null, 0);

  const root = flats[0];
  const rootAttributes = root?.attributes ?? {};
  const calls = flats.filter(
    span => span.attributes[subgraphKey] && !span.parent?.attributes[subgraphKey],
  );
  const slowest = [...calls].sort((a, b) => b.ms - a.ms)[0];
  const name = trace.operationName || traceNoName;
  const type = trace.operationType ? typeNames[trace.operationType] : undefined;
  const client = [trace.clientName, trace.clientVersion].filter(Boolean).join(' ') || undefined;
  const when = traceWhen(trace.timestamp);
  const split = when.lastIndexOf(' ');
  const codes = rootAttributes['hive.graphql.error.codes'];
  return {
    id: trace.id,
    title: traceTitle(name, traceDuration(ms), !trace.success, errors[0]?.subgraph),
    lede: traceLede({
      type,
      client,
      day: when.slice(0, split),
      time: when.slice(split + 1),
      subgraphs: trace.subgraphs?.length ?? 0,
      slowest: slowest?.subgraph
        ? { name: slowest.subgraph, duration: traceDuration(slowest.ms) }
        : undefined,
    }),
    ms,
    subgraphs: [...(trace.subgraphs ?? [])],
    flats,
    errors,
    operation: {
      hash: trace.operationHash ?? undefined,
      name: trace.operationName ?? '',
      body: dedent(text(rootAttributes['graphql.document'])),
    },
    facts: traceFacts({
      ok: trace.success,
      duration: traceDuration(ms),
      errorCodes: Array.isArray(codes) ? codes.map(text) : [],
      type,
      client,
      hash: trace.operationHash ?? undefined,
      started: when,
      http: [trace.httpMethod, trace.httpStatusCode].filter(Boolean).join(' ') || undefined,
      route: trace.httpRoute ?? undefined,
      id: trace.id,
    }),
  };
}

export type TracePage = ReturnType<typeof toTracePage>;

const colors = [1, 2, 3, 4, 5, 6] as const;
const colorOf = (page: TracePage, subgraph: string | undefined): TraceSpanColor => {
  const at = subgraph ? page.subgraphs.indexOf(subgraph) : -1;
  return at < 0 ? 'gateway' : (colors[at] ?? 'other');
};

const hiddenBy = (span: Flat, closed: readonly string[]): boolean =>
  span.parent !== undefined && (closed.includes(span.parent.id) || hiddenBy(span.parent, closed));

/** The rows of the timeline: every span but the ones under a closed span. */
export const toTraceSpans = (page: TracePage, closed: readonly string[]): TraceSpan[] =>
  page.flats
    .filter(span => !hiddenBy(span, closed))
    .map(span => ({
      id: span.id,
      name: span.name,
      depth: span.depth,
      subgraph: span.attributes[subgraphKey] ? span.subgraph : undefined,
      color: colorOf(page, span.subgraph),
      start: page.ms > 0 ? span.start / page.ms : 0,
      length: page.ms > 0 ? span.ms / page.ms : 0,
      duration: traceDuration(span.ms),
      failed: span.errorAt !== undefined,
      errorAt: span.errorAt === undefined || page.ms <= 0 ? undefined : span.errorAt / page.ms,
      children: span.under.length === 0 ? undefined : closed.includes(span.id) ? 'closed' : 'open',
    }));

export const toTraceLegend = (page: TracePage): { label: string; color: TraceSpanColor }[] => [
  { label: traceGateway, color: 'gateway' },
  ...page.subgraphs.map((label, at) => ({ label, color: colors[at] ?? ('other' as const) })),
];

/** The times over the lanes: the start, each quarter and the end. */
export const toTraceTicks = (page: TracePage): string[] =>
  [0, 1, 2, 3, 4].map(quarter =>
    quarter === 0 ? '0' : traceDuration(Math.round((page.ms * quarter) / 4)),
  );

const listed = (attributes: Attributes): SpanAttribute[] =>
  Object.entries(attributes).map(([name, value]) => ({ name, value: text(value) }));

/** What the aside says about a span, or nothing when the trace has no such span. */
export function toTraceSpan(
  page: TracePage,
  id: string,
):
  | { name: string; facts: FactEntry[]; attributes: SpanAttribute[]; resource: SpanAttribute[] }
  | undefined {
  const span = page.flats.find(entry => entry.id === id);
  if (!span) {
    return undefined;
  }
  return {
    name: span.name,
    facts: traceSpanFacts({
      failed: span.errorAt !== undefined,
      duration: traceDuration(span.ms),
      subgraph: span.subgraph,
      startsAt: traceDuration(Math.round(span.start)),
      ofTrace: page.ms > 0 ? span.ms / page.ms : 0,
      ofParent: span.parent && span.parent.ms > 0 ? span.ms / span.parent.ms : undefined,
      id: span.id,
    }),
    attributes: listed(span.attributes),
    resource: listed(span.resource),
  };
}
