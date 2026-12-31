import type {
  NavigatorOrganization,
  NavigatorProject,
  NavigatorTarget,
} from '../components/navigation/navigator/navigator';

/** The organizations the signed-in person belongs to, as the Navigator lists them. */
export const memberships: NavigatorOrganization[] = [
  { name: 'acme', plan: 'Pro', role: 'Owner' },
  { name: 'acme-labs', plan: 'Hobby', role: 'Admin' },
  { name: 'northwind', plan: 'Enterprise', role: 'Member' },
];

/** What the Navigator says about a place besides its name. */
export const placeWords = { owner: 'Owner', contract: 'Contract' };

const target = (name: string, note: string, contracts: string[] = []): NavigatorTarget => ({
  name,
  note,
  graphs: [
    { name: 'default', note },
    ...contracts.map(contract => ({ name: contract, contract: true, note: placeWords.contract })),
  ],
});

const environments = (contracts?: string[]) => [
  target('production', '1 hour ago', contracts),
  target('staging', '4 days ago'),
  target('development', '12 hours ago'),
];

const project = (name: string, targets = environments()): NavigatorProject => ({ name, targets });

/** Each organization's projects. `acme-labs` has none, for the empty states. */
const places: Record<string, NavigatorProject[]> = {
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

/** Gives every project, target and graph its address, as the app's router would. */
const withHrefs = (organization: string, projects: NavigatorProject[]): NavigatorProject[] =>
  projects.map(project => ({
    ...project,
    href: `#/${organization}/${project.name}`,
    targets: project.targets.map(target => ({
      ...target,
      href: `#/${organization}/${project.name}/${target.name}`,
      graphs: target.graphs.map(graph => ({
        ...graph,
        href: `#/${organization}/${project.name}/${target.name}?graph=${graph.name}`,
      })),
    })),
  }));

export const projectsOf: Record<string, NavigatorProject[]> = Object.fromEntries(
  Object.entries(places).map(([organization, projects]) => [
    organization,
    withHrefs(organization, projects),
  ]),
);

export const docs = {
  project: 'https://example.com/docs/projects',
  target: 'https://example.com/docs/targets',
  graph: 'https://example.com/docs/graphs',
};
