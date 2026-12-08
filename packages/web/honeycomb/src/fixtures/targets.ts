import type { TargetEntry } from '../components/blocks/target-list/target-list';

/** The targets of `storefront-api`, as the Targets block lists them. */
export const targetRows: TargetEntry[] = [
  {
    name: 'development',
    version: 'a91c0e4',
    meta: '12 min ago · Mira',
    subgraphs: '15 subgraphs',
    graphs: { count: '1 graph', names: 'default' },
    href: '#/acme/storefront-api/development',
  },
  {
    name: 'staging',
    version: '7d22b9f',
    meta: '2 h ago · Kamil',
    subgraphs: '15 subgraphs',
    graphs: { count: '1 graph', names: 'default' },
    href: '#/acme/storefront-api/staging',
  },
  {
    name: 'production',
    version: '8f3a2c1',
    meta: 'Today 14:02 · Laura',
    subgraphs: '14 subgraphs',
    graphs: { count: '2 graphs', names: 'default · public-api' },
    filled: true,
    href: '#/acme/storefront-api/production',
  },
];

export const targetNote =
  'Staging has 2 versions production doesn’t: +4 fields on Product, 1 deprecation.';

/** A project whose only target has no schema yet. */
export const targetRowsNoSchema: TargetEntry[] = [
  {
    name: 'production',
    noVersion: 'No schema yet',
    meta: 'Created just now',
    graphs: { count: '1 graph', names: 'default' },
    href: '#/acme/search/production',
  },
];

/** Targets that stretch the list: long names, many graphs, missing parts, one target more. */
export const targetRowsEdge: TargetEntry[] = [
  {
    name: 'development-preview-for-the-checkout-team',
    version: 'a91c0e4',
    meta: '12 min ago · A person with a very long display name',
    subgraphs: '128 subgraphs',
    graphs: { count: '6 graphs', names: 'default · public-api · partners · mobile · internal' },
    href: '#/acme/storefront-api/long',
  },
  { name: 'qa', version: '7d22b9f' },
  { name: 'staging', noVersion: 'No schema yet', meta: 'Created 3 days ago' },
  {
    name: 'production',
    version: '8f3a2c1',
    meta: 'Today 14:02 · Laura',
    subgraphs: '1 subgraph',
    filled: true,
    href: '#/acme/storefront-api/production',
  },
];
