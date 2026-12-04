import type {
  NavigatorOrganization,
  NavigatorProject,
  NavigatorTarget,
} from '../navigator/navigator';

/** The organizations the signed-in person belongs to, as the Navigator lists them. */
export const memberships: NavigatorOrganization[] = [
  { name: 'acme', plan: 'Pro', role: 'Owner' },
  { name: 'acme-labs', plan: 'Hobby', role: 'Admin' },
  { name: 'northwind', plan: 'Enterprise', role: 'Member' },
];

const target = (name: string, note: string, contracts: string[] = []): NavigatorTarget => ({
  name,
  note,
  graphs: [
    { name: 'default', note },
    ...contracts.map(contract => ({ name: contract, contract: true, note: 'Contract' })),
  ],
});

const environments = (contracts?: string[]) => [
  target('production', '1 hour ago', contracts),
  target('staging', '4 days ago'),
  target('development', '12 hours ago'),
];

const project = (name: string, targets = environments()): NavigatorProject => ({ name, targets });

/** Each organization's projects. `acme-labs` has none, for the empty states. */
export const projectsOf: Record<string, NavigatorProject[]> = {
  acme: [
    project('billing'),
    project('checkout-gateway'),
    {
      ...project('inventory'),
      status: { tone: 'danger', label: 'Failing' },
      note: '1 check failing',
    },
    project('notifications'),
    project('search'),
    project('storefront-api', [
      ...environments(['public-api', 'partner-api']),
      target('preview', '9 days ago'),
      target('load-test', '14 days ago'),
    ]),
    project('demo-federation'),
    project('a-project-with-a-name-long-enough-to-truncate'),
    project('warehouse'),
    project('identity', []),
  ],
  'acme-labs': [],
  northwind: [project('orders'), project('shipping')],
};

export const docs = {
  project: 'https://example.com/docs/projects',
  target: 'https://example.com/docs/targets',
  graph: 'https://example.com/docs/graphs',
};
