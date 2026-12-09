export type AccessProject = {
  name: string;
  /** What a target's last step lists. A monolith has none, so its targets are ticked. */
  parts?: 'subgraphs' | 'services';
  targets: readonly { name: string; parts?: readonly string[] }[];
};

export const accessProjects: readonly AccessProject[] = [
  {
    name: 'graphql-hive',
    parts: 'subgraphs',
    targets: [
      { name: 'production', parts: ['users', 'products', 'reviews', 'inventory'] },
      { name: 'staging', parts: ['users', 'products', 'reviews'] },
      { name: 'preview', parts: ['users', 'products'] },
    ],
  },
  {
    name: 'storefront-api',
    parts: 'services',
    targets: [
      { name: 'production', parts: ['accounts', 'billing', 'search'] },
      { name: 'staging', parts: ['accounts', 'billing'] },
    ],
  },
  { name: 'docs-site', targets: [{ name: 'production' }, { name: 'staging' }] },
];
