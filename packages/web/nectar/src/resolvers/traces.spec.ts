import { parse } from 'graphql';
import { createNectar } from '../nectar';

const now = new Date('2026-12-16T15:20:00Z');
const week = { from: '2026-12-09T15:20:00Z', to: now.toISOString() };
const target = {
  bySelector: { organizationSlug: 'acme', projectSlug: 'storefront-api', targetSlug: 'production' },
};

const Traces = parse(/* GraphQL */ `
  query Traces(
    $target: TargetReferenceInput!
    $period: DateRangeInput!
    $filter: TracesFilterInput
    $bars: TracesFilterInput
  ) {
    target(reference: $target) {
      totalRequests(period: $period)
      operationsStats(period: $period) {
        totalFailures
      }
      tracesStatusBreakdown(filter: $bars) {
        okCountTotal
        errorCountTotal
        okCountFiltered
        errorCountFiltered
      }
      traces(first: 100000, filter: $filter) {
        edges {
          node {
            id
            success
            duration
            timestamp
            subgraphs
          }
        }
      }
    }
  }
`);

const Trace = parse(/* GraphQL */ `
  query Trace($target: TargetReferenceInput!, $id: ID!) {
    target(reference: $target) {
      trace(traceId: $id) {
        id
        duration
        timestamp
        spans {
          id
          parentId
          name
          startTime
          endTime
        }
      }
    }
  }
`);

const ask = (
  nectar: ReturnType<typeof createNectar>,
  document: typeof Traces,
  variables: object,
) => {
  const { data, errors } = nectar.query(document as never, variables as never);
  expect(errors).toBeUndefined();
  return (data as any).target;
};

const sum = (values: readonly number[]) => values.reduce((total, one) => total + one, 0);

test('traces are a sample of the usage, and the chart counts the traces listed', () => {
  const nectar = createNectar({ now });
  // As in the API, the bars start at the first whole four hours after the period does.
  const drawn = { from: '2026-12-09T12:00:00Z', to: '2026-12-16T12:00:00Z' };
  const shown = { from: '2026-12-09T16:00:00Z', to: '2026-12-16T16:00:00Z' };
  const asked = (filter: object) =>
    ask(nectar, Traces, {
      target,
      period: shown,
      filter: { ...filter, period: shown },
      bars: { ...filter, period: drawn },
    });

  const all = asked({});
  const failed = asked({ success: [false], subgraphNames: ['billing'] });
  const traced = all.traces.edges.length;
  const errors = all.traces.edges.filter((edge: any) => !edge.node.success).length;

  expect(traced / all.totalRequests).toBeCloseTo(0.035, 2);
  expect(errors / traced).toBeCloseTo(all.operationsStats.totalFailures / all.totalRequests, 2);
  expect(sum(all.tracesStatusBreakdown.map((bar: any) => bar.okCountTotal))).toBe(traced - errors);
  expect(sum(all.tracesStatusBreakdown.map((bar: any) => bar.errorCountTotal))).toBe(errors);

  expect(failed.traces.edges.length).toBeGreaterThan(0);
  expect(failed.traces.edges.every((edge: any) => edge.node.subgraphs.includes('billing'))).toBe(
    true,
  );
  expect(sum(failed.tracesStatusBreakdown.map((bar: any) => bar.errorCountFiltered))).toBe(
    failed.traces.edges.length,
  );
  expect(sum(failed.tracesStatusBreakdown.map((bar: any) => bar.okCountFiltered))).toBe(0);
  expect(failed.tracesStatusBreakdown.map((bar: any) => bar.errorCountTotal)).toEqual(
    all.tracesStatusBreakdown.map((bar: any) => bar.errorCountTotal),
  );
});

test('a trace is found again by its ID an hour later, with every span inside its parent', () => {
  const first = ask(createNectar({ now }), Traces, {
    target,
    period: week,
    filter: { period: week },
  });
  const listed = first.traces.edges[500].node;
  const later = createNectar({ now: new Date(now.getTime() + 3_600_000) });
  const found = ask(later, Trace, { target, id: listed.id }).trace;

  expect(found).toMatchObject({
    id: listed.id,
    duration: listed.duration,
    timestamp: listed.timestamp,
  });
  const byId = new Map<string, any>(found.spans.map((span: any) => [span.id, span]));
  expect(byId.size).toBe(found.spans.length);
  for (const span of found.spans) {
    const parent = byId.get(span.parentId);
    expect(span.startTime <= span.endTime).toBe(true);
    if (parent) {
      expect(span.startTime >= parent.startTime && span.endTime <= parent.endTime).toBe(true);
    }
  }
  expect(found.spans.filter((span: any) => span.parentId === null)).toHaveLength(1);
});
