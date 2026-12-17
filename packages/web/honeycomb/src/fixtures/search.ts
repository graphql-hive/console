import type {
  CommandMenuGroup,
  CommandMenuItem,
} from '../components/navigation/command-menu/command-menu';
import type {
  NavigatorPlace,
  NavigatorProject,
} from '../components/navigation/navigator/navigator';
import { projectsOf } from './places';
import type { Location } from './use-place';

export type SearchResult = CommandMenuItem & {
  /** Where choosing it goes. Left out for the organization's own pages. */
  place?: NavigatorPlace;
  /** The page of that place it opens. Left out, the place keeps the page the person was on. */
  location?: Location;
  /** Other words it is found by. */
  keywords?: string[];
};

const saved = (
  id: string,
  icon: SearchResult['icon'],
  title: string,
  type: string,
): SearchResult => ({
  id,
  icon,
  title,
  type,
  subtitle: 'storefront-api / production',
  place: { project: 'storefront-api', target: 'production', graph: 'default' },
});

const projectsPage = (organization: string): SearchResult => ({
  id: 'page:projects',
  icon: 'cube',
  title: 'Projects',
  subtitle: organization,
  type: 'Page',
  location: { section: 'Projects' },
});

/**
 * Everything ⌘K can find in an organization: its places, a few pages and a few saved things. The
 * places are the organization's projects, the fixture ones unless the caller has its own.
 */
export function everything(
  organization: string,
  asked?: readonly NavigatorProject[],
): SearchResult[] {
  const projects = asked ?? projectsOf[organization] ?? [];
  const places = projects.flatMap(project => [
    {
      id: project.name,
      icon: 'cube' as const,
      title: project.name,
      subtitle: organization,
      type: 'Project',
      place: { project: project.name },
    },
    ...project.targets.flatMap(target => [
      {
        id: `${project.name}/${target.name}`,
        icon: 'target' as const,
        title: target.name,
        subtitle: project.name,
        type: 'Target',
        place: { project: project.name, target: target.name },
      },
      ...target.graphs
        .filter(graph => graph.contract)
        .map(graph => ({
          id: `${project.name}/${target.name}/${graph.name}`,
          icon: 'brackets-curly' as const,
          title: graph.name,
          subtitle: `${project.name} / ${target.name}`,
          type: 'Contract',
          place: { project: project.name, target: target.name, graph: graph.name },
        })),
    ]),
  ]);

  if (organization !== 'acme') {
    return [projectsPage(organization), ...places];
  }

  // A caller with its own places has its own saved things too: they come in as its pins.
  const stoodIn = asked
    ? []
    : [
        saved('insights:ios', 'chart-line-up', 'Insights · iOS clients, last 7 days', 'Insights'),
        saved('alert:p95', 'bell-ringing', 'Alert · p95 latency over 800ms', 'Alert rule'),
        saved('check:users', 'check-circle', 'Check · users subgraph', 'Check'),
      ];

  return [
    ...stoodIn,
    projectsPage(organization),
    {
      id: 'page:cdn',
      icon: 'globe',
      title: 'CDN',
      subtitle: 'storefront-api / production',
      type: 'Page',
      keywords: ['connect'],
      location: { section: 'Schema', page: 'CDN' },
      place: { project: 'storefront-api', target: 'production', graph: 'default' },
    },
    {
      id: 'page:composition',
      icon: 'graph',
      title: 'Composition',
      subtitle: 'storefront-api',
      type: 'Page',
      keywords: ['version', 'upgrade'],
      location: { section: 'Composition' },
      place: { project: 'storefront-api' },
    },
    ...places,
  ];
}

/** What the signed-in person has pinned to start with. */
export const startingPins = [
  'storefront-api/production',
  'insights:ios',
  'storefront-api/production/public-api',
  'alert:p95',
  'check:users',
  'billing',
  'inventory/staging',
];

const matches = (item: SearchResult, query: string) =>
  [item.title, item.subtitle ?? '', ...(item.keywords ?? [])].some(text =>
    text.toLowerCase().includes(query),
  );

/**
 * The groups ⌘K shows: with no query your pins (or every place, on the Places tab), and with one
 * the pins that match, then the places that match.
 */
export function search(
  organization: string,
  pins: readonly string[],
  query: string,
  tab: string,
  pinnedPages: readonly SearchResult[] = [],
  projects?: readonly NavigatorProject[],
): CommandMenuGroup[] {
  const text = query.trim().toLowerCase();
  const all = [...everything(organization, projects), ...pinnedPages].map(item => ({
    ...item,
    href: `#/${organization}/${encodeURIComponent(item.id)}`,
    pinned: pins.includes(item.id),
  }));
  const found = text ? all.filter(item => matches(item, text)) : all;
  const pinned = pins.flatMap(id => found.filter(item => item.id === id));
  const places = found.filter(item => !item.pinned);

  return [
    { label: 'Pinned', items: tab === 'places' ? [] : pinned },
    { label: 'Places', items: tab === 'pinned' || (!text && tab === 'all') ? [] : places },
  ];
}
