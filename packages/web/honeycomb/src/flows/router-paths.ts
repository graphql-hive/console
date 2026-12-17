import type { Address } from '../fixtures/address';
import { sidebars } from '../fixtures/navigation';
import type { Location } from '../fixtures/use-place';

// The addresses of the routed preview. A target's helpers take where it is under `/projects`,
// as `targetAt` writes it.

/** `storefront-api/targets/production`: a target's part of an address. */
export const targetAt = (project: string, target: string) => `${project}/targets/${target}`;

export const slug = (label: string) => label.toLowerCase().replaceAll(' ', '-');

export const pathTo = ({ section, page }: Location) =>
  `/${[section, ...(page ? [page] : [])].map(slug).join('/')}`;

export const placesOf = (scope: 'organization' | 'project'): Location[] =>
  [...sidebars[scope].items, ...sidebars[scope].footerItems].flatMap(entry =>
    entry.pages
      ? entry.pages.map(page => ({ section: entry.label, page: page.label }))
      : [{ section: entry.label }],
  );

// A page under a Sidebar page, such as one channel, is at that page.
export const placeAt = (pathname: string, places: Location[]): Location =>
  places
    .filter(place => pathname === pathTo(place) || pathname.startsWith(`${pathTo(place)}/`))
    .sort((a, b) => pathTo(b).length - pathTo(a).length)[0] ?? { section: '' };

export const organizationPlaces = placesOf('organization');
export const projectPlaces = placesOf('project');

export const projectPath = (project: string) => `/projects/${project}`;
export const inProject = (project: string, place: Location) =>
  `${projectPath(project)}${pathTo(place)}`;
export const compositionPath = (project: string) => inProject(project, { section: 'Composition' });
export const reportPath = (project: string) => `${compositionPath(project)}/upgrade-report`;
export const targetPath = (at: string) => `/projects/${at}/overview`;
export const schemaPath = (at: string) => `/projects/${at}/schema`;
export const typePath = (at: string, type: string) => `${schemaPath(at)}/${type}`;
export const sdlPath = (at: string) => `${schemaPath(at)}/sdl`;
export const historyPath = (at: string) => `/projects/${at}/history`;
export const versionPath = (at: string, version: string) => `${historyPath(at)}/${version}`;
export const proposalsPath = (at: string) => `/projects/${at}/proposals`;
export const proposalPath = (at: string, id: string) => `${proposalsPath(at)}/${id}`;
export const contractsPath = (at: string) => `/projects/${at}/contracts`;
export const schemaNotificationsPath = (at: string) => `/projects/${at}/notifications`;
export const cdnPath = (at: string) => `/projects/${at}/cdn`;
export const checksPath = (at: string) => `/projects/${at}/checks`;
export const checkPath = (at: string, id: string) => `${checksPath(at)}/${id}`;
export const checkRulesPath = (at: string) => `${checksPath(at)}/rules`;

// The pages under the target Sidebar's Schema item that have a screen so far.
export const schemaPages: Record<string, (at: string) => string> = {
  Schema: schemaPath,
  Proposals: proposalsPath,
  History: historyPath,
  Contracts: contractsPath,
  Notifications: schemaNotificationsPath,
  CDN: cdnPath,
};

// The same for the Checks item.
export const checksPages: Record<string, (at: string) => string> = {
  Checks: checksPath,
  Rules: checkRulesPath,
};

export const insightsPath = (at: string) => `/projects/${at}/insights`;

// The same for the Insights item.
export const insightsPages: Record<string, (at: string) => string> = {
  Overview: insightsPath,
  Operations: at => `${insightsPath(at)}/operations`,
  Clients: at => `${insightsPath(at)}/clients`,
  'Saved filters': at => `${insightsPath(at)}/saved-filters`,
};

export const alertsPath = (at: string) => `/projects/${at}/alerts`;

// The same for the Metric Alerts item.
export const alertPath = (at: string, id: string) => `${alertsPath(at)}/${id}`;
export const alertsPages: Record<string, (at: string) => string> = {
  History: alertsPath,
  Rules: at => `${alertsPath(at)}/rules`,
};

export const tracesPath = (at: string) => `/projects/${at}/traces`;

export const labPath = (at: string) => `/projects/${at}/lab`;

export const appsPath = (at: string) => `/projects/${at}/apps`;

// The same for the Apps item.
export const appsPages: Record<string, (at: string) => string> = {
  Apps: appsPath,
  Rules: at => `${appsPath(at)}/rules`,
};

export const targetSettingsPath = (at: string) => `/projects/${at}/settings`;

export const targetPages: Record<string, Record<string, (at: string) => string>> = {
  Apps: appsPages,
  Schema: schemaPages,
  Checks: checksPages,
  Insights: insightsPages,
  'Metric Alerts': alertsPages,
};

// A page under a Sidebar page, such as one check, is at that page: the longest path that fits.
export const targetLocation = (pathname: string, at: string): Location =>
  Object.entries(targetPages)
    .flatMap(([section, pages]) =>
      Object.entries(pages).map(([page, path]) => ({ section, page, path: path(at) })),
    )
    .filter(entry => pathname === entry.path || pathname.startsWith(`${entry.path}/`))
    .sort((a, b) => b.path.length - a.path.length)
    // An alert and its form are under Rules, though their addresses sit beside it.
    .map(({ section, page, path }) =>
      section === 'Metric Alerts' && pathname !== path
        ? { section, page: 'Rules' }
        : { section, page },
    )[0] ??
  (pathname.startsWith(tracesPath(at))
    ? { section: 'Traces' }
    : pathname.startsWith(labPath(at))
      ? { section: 'Lab' }
      : pathname.startsWith(targetSettingsPath(at))
        ? { section: 'Settings' }
        : { section: 'Overview' });

export const profilePath = '/profile-settings';
export const instancePath = '/manage-instance';
export const channelsPath = '/notifications/channels';
export const supportPath = '/support';
export const subscriptionPath = '/subscription';
export const managePath = `${subscriptionPath}/manage`;

const same = (a: string | undefined, b: string | undefined) => slug(a ?? '') === slug(b ?? '');

// The Sidebar's own page for what an address names: a section alone is its first page.
const pageIn = (places: Location[], { section, page }: Location) =>
  places.find(place => same(place.section, section) && (!page || same(place.page, page)));

/**
 * The address in the routed preview for a place, a page in it and one thing on that page. A place
 * alone is its first page. Undefined when the preview has no such page.
 */
export function routeOf({
  project,
  target,
  location,
  entity,
}: Omit<Address, 'organization'>): string | undefined {
  const under = (path: string | undefined) => (path && entity ? `${path}/${entity}` : path);
  if (!project) {
    const place = location ? pageIn(organizationPlaces, location) : { section: 'Dashboard' };
    return place && under(pathTo(place));
  }
  if (!target) {
    const place = pageIn(projectPlaces, location ?? { section: 'Overview' });
    return place && inProject(project, place);
  }
  const at = targetAt(project, target);
  const { section, page } = location ?? { section: 'Overview' };
  const alone = {
    Overview: targetPath,
    Traces: tracesPath,
    Lab: labPath,
    Settings: targetSettingsPath,
  };
  const single = Object.entries(alone).find(([label]) => same(label, section))?.[1];
  if (single) {
    return same(section, 'Traces') ? under(single(at)) : single(at);
  }
  const pages = Object.entries(targetPages).find(([label]) => same(label, section))?.[1];
  // A rule's page sits beside History and Rules, not under either.
  if (entity && same(section, 'Metric Alerts')) {
    return alertPath(at, entity);
  }
  const path = Object.entries(pages ?? {}).find(([label], index) =>
    page ? same(label, page) : index === 0,
  )?.[1];
  return under(path?.(at));
}
