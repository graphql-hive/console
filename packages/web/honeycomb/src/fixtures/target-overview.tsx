import type { ReactNode } from 'react';
import type { LinkProps } from '@graphql-hive/honeycomb-primitives';
import type { StatGroupEntry } from '../components/blocks/stat-group/stat-group';
import type { BarEntry } from '../components/data/bars/bars';
import { plural } from './labels';
import { settingsOrganization as org } from './settings';

/** What the page says around a target's versions and its week of numbers. */
export const targetOverviewWords = {
  verdicts: {
    BREAKING: { tone: 'danger', label: 'Breaking' },
    DANGEROUS: { tone: 'warning', label: 'Dangerous' },
    SAFE: { tone: 'success', label: 'Safe' },
  },
  removed: (service: string | null | undefined) => `Removed the ${service} subgraph`,
  noChanges: 'No schema changes',
  andMore: (first: string | undefined, more: number) =>
    `${first}, and ${plural(more, 'more change')}`,
  subgraph: (service: string) => `${service} subgraph`,
  live: 'Live',
  when: (day: string, time: string) => `${day} ${time}`,
  week: {
    requests: 'Requests',
    errorRate: 'Error rate',
    latency: 'p95 latency',
    clients: 'Clients',
  },
  milliseconds: (ms: number) => `${ms}ms`,
  newClients: (count: number) => (count > 0 ? `${count} new` : 'none new'),
} as const;

const project = 'storefront-api';
const docs = 'https://the-guild.dev/graphql/hive/docs';
const trend = [3, 3.4, 3.1, 4.2, 3.8, 4.9, 4.6, 5.6, 5.9];

/** Figma's Clients block on Target overview: the share of requests each client sent. */
export const targetClients: BarEntry[] = [
  { label: 'ios-app', value: '41%', share: 0.41 },
  { label: 'web', value: '32%', share: 0.32 },
  { label: 'admin-app', value: '18%', share: 0.18 },
  { label: 'unknown', value: '8%', share: 0.08 },
];

export const targetWeek: StatGroupEntry[] = [
  { label: 'Requests', value: '3.4M', change: '↑ 5.8%', tone: 'success', trend },
  { label: 'Error rate', value: '0.28%', change: '↓ 0.03 pts', tone: 'success', trend },
  { label: 'p95 latency', value: '186ms', change: '↓ 9ms', tone: 'success', trend },
  { label: 'Clients', value: '38', change: '2 new', trend },
];

/** A target nothing has reported to yet. */
export const targetWeekNone: StatGroupEntry[] = [
  'Requests',
  'Per minute',
  'Operations',
  'Success rate',
].map(label => ({ label, value: '–', change: 'No data yet' }));

type Head = { overline: string; highlight: string; title: string; lede: ReactNode };

type Note = {
  tone: 'accent' | 'neutral';
  title: string;
  link: LinkProps;
  /** A sentence, then rows of a short name and what it is, or an address to copy out. */
  text?: string;
  rows?: readonly { name: string; value: string }[];
  code?: string;
  wide?: boolean;
};

const whatsATarget: Note = {
  tone: 'accent',
  title: 'What’s a target?',
  text: 'One place your API runs, like production or staging. It has its own schema history, checks, usage and access tokens.',
  link: { children: 'Projects and targets', href: `${docs}/management/projects`, target: '_blank' },
};

const graphs: Note = {
  tone: 'neutral',
  title: 'Graphs here',
  text: 'This target serves 2 graphs from the same subgraphs.',
  rows: [
    { name: 'default', value: 'full supergraph' },
    { name: 'public-api', value: 'contract, 64% of fields' },
  ],
  link: {
    children: 'What is a graph?',
    href: `${docs}/schema-registry/contracts`,
    target: '_blank',
  },
};

const connect: Note = {
  tone: 'neutral',
  title: 'Connect',
  text: 'Gateways fetch the supergraph from the Hive CDN.',
  code: 'cdn.graphql-hive.com/\nartifacts/v1/7c2e…/supergraph',
  link: { kind: 'internal', children: 'Connect a gateway', href: '#schema/cdn' },
};

const recently: Note = {
  tone: 'neutral',
  title: 'Recently',
  wide: true,
  rows: [
    { name: '14:02', value: '8f3a2c1 published' },
    { name: '13:40', value: 'Check passed · users' },
    { name: '09:15', value: 'c40de71 published' },
    { name: 'Yesterday', value: 'New client: web 2026.11.14' },
  ],
  link: { kind: 'internal', children: 'All activity', href: '#activity' },
};

/** The wording of Figma's Target overview page. */
export const targetOverview = {
  project,
  heads: {
    default: {
      overline: 'Target · Last 7 days',
      highlight: 'Two publishes',
      title: 'today. Nothing broke.',
      lede: (
        <>
          Version <strong>8f3a2c1</strong> has been live since 14:02. <strong>38 clients</strong>{' '}
          sent <strong>3.4M requests</strong> this week with a <strong>0.28%</strong> error rate.{' '}
          <strong>18 fields</strong> haven’t been queried in 30 days, so they’re safe to remove.
        </>
      ),
    },
    // Figma draws no target with a schema and no traffic: a stand-in.
    'no usage': {
      overline: 'Target · Last 7 days',
      highlight: 'Two publishes',
      title: 'today. No traffic yet.',
      lede: (
        <>
          Version <strong>8f3a2c1</strong> has been live since 14:02. Nothing has reported
          operations to this target, so there are no clients or numbers to show.
        </>
      ),
    },
  } satisfies Record<string, Head>,
  noSchema: (target: string): Head => ({
    overline: 'Target',
    highlight: 'No schema',
    title: 'yet.',
    lede: `${target} was created a moment ago. Publish a schema to it with the Hive CLI, and its history, checks and usage start here.`,
  }),
  publish: {
    fileName: 'Terminal',
    command: (target: string) =>
      `hive schema:publish --target "${org}/${project}/${target}" schema.graphql`,
    copy: 'Copy',
    copied: 'Copied',
  },
  history: {
    title: 'Schema history',
    link: 'All versions',
    none: (target: string) => `No schema has been published to ${project} / ${target} yet.`,
  },
  clients: {
    title: 'Clients',
    link: 'Insights',
    description:
      'Clients identify themselves with a name and version in each request. Unnamed traffic shows as unknown.',
    none: 'No clients reported operations in the last 7 days.',
  },
  unused: {
    title: 'Safe to remove',
    link: 'Open in Schema',
    window: 'last 30 days',
    count: '18',
    sentence:
      'fields haven’t been queried by any client in 30 days. Removing them won’t break anything Hive has seen, and schema checks will confirm it before you merge.',
    examples: ['User.legacyId', 'Order.legacyTotal', 'Query.searchV1'],
    more: '+15 more',
    none: 'Nothing to check until a schema is published.',
    // Figma draws no target with a schema and no traffic: a stand-in.
    noUsage: 'Nothing to check until clients report operations.',
  },
  week: {
    title: 'The week in numbers',
    none: 'Numbers appear here once your first operations are reported.',
  },
  notes: {
    federation: [whatsATarget, graphs, connect, recently],
    // One graph, so nothing to say about graphs.
    monolith: [
      whatsATarget,
      {
        ...connect,
        text: 'Gateways and clients fetch the schema from the Hive CDN.',
        code: 'cdn.graphql-hive.com/\nartifacts/v1/7c2e…/sdl',
      },
      recently,
    ],
    new: [whatsATarget],
  } satisfies Record<string, Note[]>,
  failed: 'Couldn’t load this target’s overview.',
  retry: 'Try again',
};

export type TargetNote = Note;

const many = (count: number, one: string, more: string) => `${count} ${count === 1 ? one : more}`;

/** What the head and the notes say about a target nectar answered for. */
export type TargetWords = {
  version?: string;
  since?: string;
  publishes: number;
  clients: number;
  requests: string;
  errorRate: string;
  unused: number;
};

/** The head for a week as it went, in the wording of Figma's default head. */
export const targetHeadFor = (words: TargetWords, usage: boolean): Head => ({
  overline: 'Target · Last 7 days',
  highlight: words.publishes === 0 ? 'No publishes' : many(words.publishes, 'publish', 'publishes'),
  title: usage ? 'this week.' : 'this week. No traffic yet.',
  lede: (
    <>
      Version <strong>{words.version}</strong> has been live since {words.since}.{' '}
      {usage ? (
        <>
          <strong>{many(words.clients, 'client', 'clients')}</strong> sent{' '}
          <strong>{words.requests} requests</strong> this week with a{' '}
          <strong>{words.errorRate}</strong> error rate.{' '}
          {words.unused > 0 ? (
            <>
              <strong>{many(words.unused, 'field', 'fields')}</strong>{' '}
              {words.unused === 1 ? 'hasn’t' : 'haven’t'} been queried in 30 days, so{' '}
              {words.unused === 1 ? 'it’s' : 'they’re'} safe to remove.
            </>
          ) : null}
        </>
      ) : (
        'Nothing has reported operations to this target, so there are no clients or numbers to show.'
      )}
    </>
  ),
});

/** The notes for a target nectar answered for: its contracts, its CDN address and its latest versions. */
export function targetNotesFor(live: {
  monolith: boolean;
  contracts: readonly string[];
  cdnUrl: string;
  published: readonly { when: string; version: string }[];
}): Note[] {
  const address = live.cdnUrl.replace(/^https?:\/\//, '').replace('/artifacts/', '/\nartifacts/');
  return [
    whatsATarget,
    ...(live.contracts.length > 0
      ? [
          {
            ...graphs,
            text: `This target serves ${live.contracts.length + 1} graphs from the same subgraphs.`,
            rows: [graphs.rows![0]!, ...live.contracts.map(name => ({ name, value: 'contract' }))],
          },
        ]
      : []),
    {
      ...connect,
      text: live.monolith
        ? 'Gateways and clients fetch the schema from the Hive CDN.'
        : connect.text,
      code: `${address}/${live.monolith ? 'sdl' : 'supergraph'}`,
    },
    ...(live.published.length > 0
      ? [
          {
            ...recently,
            rows: live.published.map(entry => ({
              name: entry.when,
              value: `${entry.version} published`,
            })),
          },
        ]
      : []),
  ];
}
