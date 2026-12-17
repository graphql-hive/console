import type { FactEntry } from '@graphql-hive/honeycomb-primitives';
import type { SpanAttribute } from '../components/blocks/traces/span-attributes';
import type { TraceErrorProps } from '../components/blocks/traces/trace-error';
import type { TraceSpan, TraceSpanColor } from '../components/blocks/traces/trace-timeline';
import { traceDuration } from './traces';

type Node = {
  name: string;
  subgraph?: string;
  /** In ms from the start of the trace. */
  start: number;
  ms: number;
  /** When it failed, in ms from the start of the trace. */
  errorAt?: number;
  /** Starts closed, with this many spans under it. */
  hidden?: number;
  children?: Node[];
};

type Page = {
  id: string;
  title: string;
  lede: string;
  ms: number;
  spans: number;
  /** The subgraphs in the legend's order: each takes the next series color. */
  subgraphs: string[];
  root: Node;
  errors: (TraceErrorProps & { id: string })[];
  operation: { hash: string; name: string; type: string; body: string };
  facts: FactEntry[];
  more?: string;
};

const node = (
  name: string,
  start: number,
  ms: number,
  children?: Node[],
  rest: Partial<Node> = {},
): Node => ({ name, start, ms, children, ...rest });

const call = (
  subgraph: string,
  start: number,
  ms: number,
  rest: Partial<Node> = {},
  fetch = true,
): Node =>
  node(
    'subgraph.execute',
    start,
    ms,
    fetch ? [node('http.fetch', start + (ms > 100 ? 1 : 0), ms - (ms > 1000 ? 0 : 2))] : undefined,
    { subgraph, ...rest },
  );

const request = (
  ms: number,
  steps: [operation: number, parse: number, validate: number, context: number, execute: number],
  starts: [operation: number, parse: number, validate: number, context: number, execute: number],
  calls: Node[],
): Node =>
  node('POST /graphql', 0, ms, [
    node('graphql.operation', starts[0], steps[0], [
      node('graphql.parse', starts[1], steps[1]),
      node('graphql.validate', starts[2], steps[2]),
      node('graphql.context', starts[3], steps[3]),
      node('graphql.execute', starts[4], steps[4], calls),
    ]),
  ]);

const about = (
  ok: boolean,
  duration: string,
  type: string,
  hash: string,
  started: string,
  id: string,
): FactEntry[] => [
  { label: 'Result', value: ok ? 'Ok' : 'Error', kind: 'status', tone: ok ? 'success' : 'danger' },
  { label: 'Duration', value: duration, kind: 'code' },
  ...(ok ? [] : [{ label: 'Error code', value: 'DOWNSTREAM', kind: 'code' as const }]),
  { label: 'Type', value: type },
  { label: 'Client', value: 'web 4.12.0' },
  { label: 'Operation hash', value: hash, kind: 'code' },
  { label: 'Started', value: started },
  { label: 'HTTP', value: 'POST 200', kind: 'code' },
  { label: 'Route', value: '/graphql', kind: 'code' },
  { label: 'Trace ID', value: `${id.slice(0, 8)}…${id.slice(-7)}`, kind: 'code' },
];

const abort = (id: string, at: string, after: string): TraceErrorProps & { id: string } => ({
  id,
  type: 'AbortError',
  subgraph: 'payments',
  at: `at ${at}`,
  message: `The request to payments was aborted after ${after}.`,
  stack: [
    'AbortError: This operation was aborted',
    '    at fetchSubgraph (gateway/transport.js:118:15)',
    '    at executePlan (gateway/executor.js:402:9)',
  ],
});

/** The three traces Figma draws: one that failed, one that didn't, and a long one. */
export const tracePages = {
  failed: {
    id: '3f9c2a71d04e8b6655c1a0b37e92f41d',
    title: 'checkout failed in payments after 1.84s.',
    lede: 'A mutation from web 4.12.0 on 17 Nov at 14:02:31. It called four subgraphs, and 77% of the time went to payments.',
    ms: 1840,
    spans: 14,
    subgraphs: ['users', 'products', 'inventory', 'payments'],
    root: request(
      1840,
      [1830, 2, 12, 13, 1800],
      [3, 3, 7, 17, 31],
      [
        call('users', 34, 84),
        call('products', 120, 281),
        call('inventory', 120, 147),
        call('payments', 405, 1420, { errorAt: 1820 }),
      ],
    ),
    errors: [abort('abort', '1.82s', '1.4s')],
    operation: {
      hash: '6b1f3c',
      name: 'checkout',
      type: 'mutation',
      body: [
        'mutation checkout($cartId: ID!, $card: CardInput!) {',
        '  checkout(cartId: $cartId) {',
        '    order {',
        '      id',
        '      items { product { name } inStock }',
        '    }',
        '    payment(card: $card) { status receiptUrl }',
        '  }',
        '}',
      ].join('\n'),
    },
    facts: about(
      false,
      '1.84s',
      'Mutation',
      '6b1f3c',
      '17 Nov 14:02:31',
      '3f9c2a71d04e8b6655c1a0b37e92f41d',
    ),
  },
  ok: {
    id: 'a817e0d2b94c4f13aa0276c5d8e1b309',
    title: 'productPage took 212ms.',
    lede: 'A query from web 4.12.0 on 17 Nov at 14:02:30. It called three subgraphs; reviews took the longest, at 106ms.',
    ms: 212,
    spans: 12,
    subgraphs: ['products', 'reviews', 'inventory'],
    root: request(
      212,
      [208, 1, 3, 5, 198],
      [2, 2, 3, 6, 11],
      [call('products', 12, 84), call('reviews', 98, 106), call('inventory', 98, 43)],
    ),
    errors: [],
    operation: {
      hash: 'd41a07',
      name: 'productPage',
      type: 'query',
      // Figma draws the first four lines. The rest are invented.
      body: [
        'query productPage($id: ID!) {',
        '  product(id: $id) {',
        '    name inStock',
        '    reviews(first: 5) { rating body }',
        '  }',
        '}',
      ].join('\n'),
    },
    facts: about(
      true,
      '212ms',
      'Query',
      'd41a07',
      '17 Nov 14:02:30',
      'a817e0d2b94c4f13aa0276c5d8e1b309',
    ),
  },
  long: {
    id: '92fd3b18c2a94e07b6d15f3a8e40c7d1',
    title: 'orderHistory failed in payments after 5.01s.',
    lede: 'A query from web 4.12.0 on 17 Nov at 14:02:28. It made six requests to four subgraphs.',
    ms: 5010,
    spans: 172,
    subgraphs: ['users', 'products', 'reviews', 'payments'],
    root: request(
      5010,
      [5000, 5, 22, 13, 4960],
      [0, 0, 9, 28, 47],
      [
        call('users', 47, 264, { hidden: 1 }, false),
        call('products', 309, 593, { hidden: 24 }, false),
        call('products', 908, 722, { hidden: 40 }, false),
        call('reviews', 1629, 848, { hidden: 58 }, false),
        call('reviews', 2482, 678, { hidden: 36 }, false),
        call('payments', 3165, 1830, { errorAt: 4945 }),
      ],
    ),
    errors: [abort('abort', '4.95s', '1.8s')],
    operation: {
      hash: '9c02be',
      name: 'orderHistory',
      type: 'query',
      // Invented: Figma's frame is cut off above the operation.
      body: [
        'query orderHistory($first: Int!) {',
        '  me {',
        '    orders(first: $first) {',
        '      id',
        '      items { product { name reviews(first: 3) { rating } } }',
        '      payment { status }',
        '    }',
        '  }',
        '}',
      ].join('\n'),
    },
    facts: about(
      false,
      '5.01s',
      'Query',
      '9c02be',
      '17 Nov 14:02:28',
      '92fd3b18c2a94e07b6d15f3a8e40c7d1',
    ),
    more: 'Spans under each subgraph call are collapsed, except where something failed.',
  },
} satisfies Record<string, Page>;

export type TracePageKey = keyof typeof tracePages;

type Flat = Node & { id: string; depth: number; parent?: Flat; under: Flat[] };

// A span's place in the tree is its id: "0.0.3.1".
const flatten = (root: Node): Flat[] => {
  const out: Flat[] = [];
  const walk = (item: Node, id: string, depth: number, parent?: Flat) => {
    // The spans a closed call hides aren't drawn in Figma: one request after another.
    const made =
      item.hidden && !item.children
        ? Array.from({ length: item.hidden }, (_, index) =>
            node(
              'http.fetch',
              item.start + (item.ms / item.hidden!) * index,
              Math.max(1, item.ms / item.hidden! - 1),
            ),
          )
        : (item.children ?? []);
    const flat: Flat = { ...item, id, depth, parent, under: [] };
    out.push(flat);
    for (const [index, child] of made.entries()) {
      walk(child, `${id}.${index}`, depth + 1, flat);
    }
    flat.under = out.filter(other => other.parent === flat);
  };
  walk(root, '0', 0);
  return out;
};

const flats = Object.fromEntries(
  Object.entries(tracePages).map(([key, page]) => [key, flatten(page.root)]),
) as Record<TracePageKey, Flat[]>;

/** The spans that start closed: the calls whose spans Figma collapses. */
export const traceClosedAtFirst = (key: TracePageKey): string[] =>
  flats[key].filter(span => span.hidden).map(span => span.id);

/** Every span with something under it. */
export const traceParents = (key: TracePageKey): string[] =>
  flats[key].filter(span => span.under.length > 0).map(span => span.id);

const colorOf = (page: Page, span: Flat): TraceSpanColor => {
  const subgraph = span.subgraph ?? span.parent?.subgraph;
  const at = subgraph ? page.subgraphs.indexOf(subgraph) : -1;
  return at < 0 ? 'gateway' : (([1, 2, 3, 4, 5, 6] as const)[at] ?? 'other');
};

const failedIn = (span: Flat) => span.errorAt !== undefined;

/** The rows of the timeline: every span but the ones under a closed span. */
export const traceSpans = (key: TracePageKey, closed: readonly string[]): TraceSpan[] => {
  const page: Page = tracePages[key];
  return flats[key]
    .filter(span => !closed.some(id => span.id.startsWith(`${id}.`)))
    .map(span => ({
      id: span.id,
      name: span.name,
      depth: span.depth,
      subgraph: span.subgraph,
      color: colorOf(page, span),
      start: span.start / page.ms,
      length: span.ms / page.ms,
      duration: traceDuration(span.ms),
      failed: failedIn(span),
      errorAt: span.errorAt === undefined ? undefined : span.errorAt / page.ms,
      children: span.under.length === 0 ? undefined : closed.includes(span.id) ? 'closed' : 'open',
      hidden: span.hidden,
    }));
};

export const traceLegend = (key: TracePageKey): { label: string; color: TraceSpanColor }[] => [
  { label: 'Gateway', color: 'gateway' },
  ...tracePages[key].subgraphs.map((label, at) => ({
    label,
    color: ([1, 2, 3, 4, 5, 6] as const)[at] ?? ('other' as const),
  })),
];

/** The times over the lanes: the start, each quarter and the end. */
export const traceTicks = (key: TracePageKey): string[] => {
  const { ms } = tracePages[key];
  return [0, 1, 2, 3, 4].map(quarter =>
    quarter === 0 ? '0' : traceDuration(Math.round((ms * quarter) / 4)),
  );
};

const hex = '0123456789abcdef';
const spanId = (key: TracePageKey, span: Flat) =>
  // The one span ID Figma draws.
  key === 'failed' && span.subgraph === 'payments'
    ? 'b7ad6b71'
    : Array.from(
        { length: 8 },
        (_, at) => hex[(span.id.length * 5 + span.start + at * 7 + span.ms) % 16 | 0],
      ).join('');

const percent = (share: number) => `${Math.round(share * 100)}%`;

/** What the aside says about a span, or nothing when the trace has no such span. */
export const traceSpan = (
  key: TracePageKey,
  id: string,
): { name: string; facts: FactEntry[]; attributes: SpanAttribute[] } | undefined => {
  const page: Page = tracePages[key];
  const span = flats[key].find(entry => entry.id === id);
  if (!span) {
    return undefined;
  }
  const subgraph = span.subgraph ?? span.parent?.subgraph;
  const failed = failedIn(span);
  return {
    name: span.name,
    facts: [
      {
        label: 'Result',
        value: failed ? 'Error' : 'Ok',
        kind: 'status',
        tone: failed ? 'danger' : 'success',
      },
      { label: 'Duration', value: traceDuration(span.ms), kind: 'code' },
      ...(subgraph
        ? [{ label: 'Subgraph', value: subgraph, kind: 'label' as const, icon: 'package' as const }]
        : []),
      { label: 'Starts at', value: traceDuration(Math.round(span.start)), kind: 'code' },
      { label: 'Share of trace', value: percent(span.ms / page.ms), kind: 'code' },
      ...(span.parent
        ? [
            {
              label: 'Share of parent',
              value: percent(span.ms / span.parent.ms),
              kind: 'code' as const,
            },
          ]
        : []),
      { label: 'Span ID', value: spanId(key, span), kind: 'code' },
    ],
    // Figma draws the attributes of one span. The others get the ones that fit their kind.
    attributes: [
      ...(subgraph ? [{ name: 'hive.gateway.upstream.subgraph.name', value: subgraph }] : []),
      { name: 'graphql.operation.name', value: page.operation.name },
      { name: 'graphql.operation.type', value: page.operation.type },
      ...(subgraph || span.depth === 0
        ? [
            { name: 'http.method', value: 'POST' },
            {
              name: 'http.url',
              value: subgraph
                ? `https://${subgraph}.example.com/graphql`
                : 'https://api.example.com/graphql',
            },
          ]
        : []),
      ...(failed ? [{ name: 'hive.graphql.error.count', value: '1' }] : []),
    ],
  };
};

export const traceResourceAttributes: SpanAttribute[] = [
  { name: 'service.name', value: 'hive-gateway' },
  { name: 'service.version', value: '2.1.4' },
  { name: 'deployment.environment', value: 'production' },
];

export const tracePageText = {
  back: 'All traces',
  overline: (id: string) => `Trace · ${id.slice(0, 8)}`,
  timeline: {
    title: 'Timeline',
    count: (spans: number) => `${spans} spans`,
    shown: (shown: number, all: number) => `${shown} of ${all} spans shown.`,
    expandAll: 'Expand all',
    spans: 'Spans',
    span: 'Span',
    duration: 'Duration',
    open: (name: string) => `Show the spans under ${name}`,
    close: (name: string) => `Hide the spans under ${name}`,
  },
  errors: 'Errors',
  operation: 'Operation',
  about: 'About this trace',
  more: (operation: string) => `More from ${operation}`,
  insights: 'Open in Insights',
  all: (operation: string) => `All ${operation} traces`,
  withErrors: (operation: string) => `${operation} traces with errors`,
  attributes: 'Attributes',
  resource: 'Resource attributes',
  notFound: {
    title: 'This trace can’t be found.',
    lede: 'The link may be for another target, or the trace may be more than a year old.',
  },
  couldntLoad: 'This trace couldn’t load.',
};

/** The head of a trace's page: "checkout failed in payments after 1.84s." */
export const traceTitle = (
  operation: string,
  duration: string,
  failed: boolean,
  subgraph?: string,
) =>
  failed
    ? `${operation} failed${subgraph ? ` in ${subgraph}` : ''} after ${duration}.`
    : `${operation} took ${duration}.`;

export const traceNoName = 'An unnamed operation';

const spelled = ['no', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine'];
const kinds: Record<string, string> = {
  query: 'A query',
  mutation: 'A mutation',
  subscription: 'A subscription',
};

/** The lede of a trace's page: what was sent, by whom and when, and where the time went. */
export const traceLede = (trace: {
  type?: string;
  client?: string;
  day: string;
  time: string;
  subgraphs: number;
  slowest?: { name: string; duration: string };
}) =>
  `${kinds[trace.type ?? ''] ?? 'A request'}${trace.client ? ` from ${trace.client}` : ''} on ${trace.day} at ${trace.time}. ${
    trace.subgraphs === 0 || !trace.slowest
      ? 'It called no subgraph.'
      : trace.subgraphs === 1
        ? `It called one subgraph, ${trace.slowest.name}, which took ${trace.slowest.duration}.`
        : `It called ${spelled[trace.subgraphs] ?? trace.subgraphs} subgraphs; ${trace.slowest.name} took the longest, at ${trace.slowest.duration}.`
  }`;

/** The facts in About this trace. */
export const traceFacts = (trace: {
  ok: boolean;
  duration: string;
  errorCodes: readonly string[];
  type?: string;
  client?: string;
  hash?: string;
  started: string;
  http?: string;
  route?: string;
  id: string;
}): FactEntry[] => [
  {
    label: 'Result',
    value: trace.ok ? 'Ok' : 'Error',
    kind: 'status',
    tone: trace.ok ? 'success' : 'danger',
  },
  { label: 'Duration', value: trace.duration, kind: 'code' },
  ...trace.errorCodes.map(code => ({ label: 'Error code', value: code, kind: 'code' as const })),
  ...(trace.type ? [{ label: 'Type', value: trace.type }] : []),
  ...(trace.client ? [{ label: 'Client', value: trace.client }] : []),
  ...(trace.hash ? [{ label: 'Operation hash', value: trace.hash, kind: 'code' as const }] : []),
  { label: 'Started', value: trace.started },
  ...(trace.http ? [{ label: 'HTTP', value: trace.http, kind: 'code' as const }] : []),
  ...(trace.route ? [{ label: 'Route', value: trace.route, kind: 'code' as const }] : []),
  {
    label: 'Trace ID',
    value: trace.id.length > 16 ? `${trace.id.slice(0, 8)}…${trace.id.slice(-7)}` : trace.id,
    kind: 'code',
  },
];

/** The facts the aside gives about one span. */
export const traceSpanFacts = (span: {
  failed: boolean;
  duration: string;
  subgraph?: string;
  startsAt: string;
  ofTrace: number;
  ofParent?: number;
  id: string;
}): FactEntry[] => [
  {
    label: 'Result',
    value: span.failed ? 'Error' : 'Ok',
    kind: 'status',
    tone: span.failed ? 'danger' : 'success',
  },
  { label: 'Duration', value: span.duration, kind: 'code' },
  ...(span.subgraph
    ? [
        {
          label: 'Subgraph',
          value: span.subgraph,
          kind: 'label' as const,
          icon: 'package' as const,
        },
      ]
    : []),
  { label: 'Starts at', value: span.startsAt, kind: 'code' },
  { label: 'Share of trace', value: percent(span.ofTrace), kind: 'code' },
  ...(span.ofParent === undefined
    ? []
    : [{ label: 'Share of parent', value: percent(span.ofParent), kind: 'code' as const }]),
  { label: 'Span ID', value: span.id, kind: 'code' },
];

/** When in the trace an error happened: "at 1.82s". */
export const traceErrorAt = (at: string) => `at ${at}`;

export const traceGateway = 'Gateway';
