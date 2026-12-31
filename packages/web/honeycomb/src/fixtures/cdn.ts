import type { SchemaProject } from './schema';

const base = 'https://cdn.graphql-hive.com/artifacts/v1/7c2e91b4-5a0d-4f63-8e17-c3b2d60f94aa';
const key = '<hive_cdn_access_key>';

/** The default graph, in the address and the picker. */
export const defaultGraph = 'default';

export const cdnUrl = (graph: string) =>
  graph === defaultGraph ? base : `${base}/contracts/${graph}`;

export const cdnGateways = [
  { value: 'hive-gateway', label: 'Hive Gateway' },
  { value: 'hive-router', label: 'Hive Router' },
  { value: 'apollo-router', label: 'Apollo Router' },
  { value: 'grafbase-gateway', label: 'Grafbase Gateway' },
] as const;

export type CdnGateway = (typeof cdnGateways)[number]['value'];

// The commands are the ones the Connect dialog of today's app gives.
export const cdnCommands: Record<CdnGateway, (url: string) => string[]> = {
  'hive-gateway': url => [
    'docker run --name hive-gateway --rm -p 4000:4000 \\',
    '  ghcr.io/graphql-hive/gateway supergraph \\',
    `  "${url}" \\`,
    `  --hive-cdn-key '${key}'`,
  ],
  'hive-router': url => [
    'docker run --name hive-router --rm -p 4000:4000 \\',
    `  --env HIVE_CDN_ENDPOINT="${url}" \\`,
    `  --env HIVE_CDN_KEY="${key}" \\`,
    '  ghcr.io/graphql-hive/router',
  ],
  'apollo-router': url => [
    'docker run --name apollo-router -p 4000:4000 --rm \\',
    `  --env HIVE_CDN_ENDPOINT="${url}" \\`,
    `  --env HIVE_CDN_KEY="${key}" \\`,
    '  ghcr.io/graphql-hive/apollo-router',
  ],
  'grafbase-gateway': url => [
    'docker run --name grafbase-gateway -p 5000:5000 --rm \\',
    `  --env HIVE_CDN_ENDPOINT="${url}" \\`,
    `  --env HIVE_CDN_KEY="${key}" \\`,
    '  ghcr.io/grafbase/gateway',
  ],
};

export const cdnDocs: Record<CdnGateway, { label: string; href: string }> = {
  'hive-gateway': { label: 'Hive Gateway docs', href: 'https://example.com/docs/gateway' },
  'hive-router': { label: 'Hive Router docs', href: 'https://example.com/docs/router' },
  'apollo-router': {
    label: 'Apollo Router docs',
    href: 'https://example.com/docs/other-integrations/apollo-router',
  },
  'grafbase-gateway': {
    label: 'Grafbase Gateway docs',
    href: 'https://example.com/docs/other-integrations/grafbase-gateway',
  },
};

export const cdnExample = (url: string, path: string) => [
  `curl -H 'X-Hive-CDN-Key: ${key}' \\`,
  `  ${url}${path}`,
];

export type CdnArtifactData = {
  id: string;
  name: string;
  description: string;
  path: string;
  /** Only the default graph has it. */
  defaultOnly?: boolean;
  /** It has an example to show under the table. */
  example?: boolean;
};

const apiSchema: CdnArtifactData = {
  id: 'sdl',
  name: 'API schema',
  description: 'What clients see. For code generators and editors.',
  path: '/sdl',
};

export const cdnArtifacts: Record<SchemaProject, readonly CdnArtifactData[]> = {
  federation: [
    {
      id: 'supergraph',
      name: 'Supergraph',
      description: 'What a federation gateway runs. Keep it private.',
      path: '/supergraph',
    },
    apiSchema,
    {
      id: 'services',
      name: 'Subgraphs',
      description: 'Every subgraph’s name, URL and schema, as JSON.',
      path: '/services',
      defaultOnly: true,
    },
    {
      id: 'manifest',
      name: 'Manifest',
      description: 'Every graph’s current version, when all of them compose.',
      path: '/manifest.json',
      defaultOnly: true,
      example: true,
    },
  ],
  monolith: [
    apiSchema,
    {
      id: 'metadata',
      name: 'Metadata',
      description: 'Extra JSON sent with a publish, such as GraphQL Mesh metadata.',
      path: '/metadata',
    },
  ],
  stitching: [
    apiSchema,
    {
      // Figma's caption names this row and doesn't draw it.
      id: 'services',
      name: 'Services',
      description: 'Every service’s name, URL and schema, as JSON.',
      path: '/services',
    },
  ],
};

export const manifestExample = [
  '{',
  '  "graphs": {',
  '    "default": { "id": "…", "currentVersion": { "id": "…", "artifactPath": "version/8f3a2c1e-…" } },',
  '    "public-api": { "id": "…", "currentVersion": { "id": "…", "artifactPath": "version/8f3a2c1e-…/contracts/public-api" } }',
  '  }',
  '}',
];

export const cdn = {
  overline: 'Schema',
  title: 'CDN',
  lede: (project: SchemaProject) =>
    project === 'federation'
      ? 'Every version that composes is published here, for gateways and tools to fetch.'
      : 'Every valid version is published here, for clients and tools to fetch.',
  docs: { children: 'How the CDN works', href: 'https://example.com/docs/high-availability-cdn' },
  graph: { label: 'Graph', default: 'Default graph' },
  nothingYet: 'Nothing to fetch yet. Requests get a 404 until a version composes.',
  connect: { title: 'Connect a gateway', gateways: 'Gateway' },
  command: 'Command',
  copy: 'Copy',
  copied: 'Copied',
  files: {
    title: 'Fetch a file',
    columns: { artifact: 'Artifact', description: 'What it is', path: 'Path', actions: 'Actions' },
  },
  example: 'Example',
  exampleResponse: 'Example response',
  showExample: 'Example',
  hideExample: 'Hide example',
  copyUrl: 'Copy URL',
  defaultOnly: 'Default graph only.',
  serving: {
    title: 'Serving now',
    text: (project: SchemaProject) =>
      project === 'federation' ? '8f3a2c1, since today 14:02.' : '2c7b914, since yesterday 15:20.',
    since: (version: string, day: string, time: string) => `${version}, since ${day} ${time}.`,
    link: 'Open version',
  },
  token: {
    title: 'Token',
    text: `Replace ${key} with a CDN token. CDN tokens can only read, and only from this target.`,
    link: 'CDN Tokens',
  },
  mirror: {
    title: 'Mirror',
    text: 'The same files on another network, for when the CDN is down.',
    url: base.replace('cdn.', 'cdn-mirror.'),
  },
  // Figma draws no confirmation for the copy buttons and no failed load.
  urlCopied: 'URL copied',
  failed: 'The CDN details couldn’t be loaded. Nothing was changed.',
  retry: 'Retry',
};
