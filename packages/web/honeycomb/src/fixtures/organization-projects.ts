import type {
  OrganizationProject,
  OrganizationProjectsLabels,
} from '../components/blocks/organization-projects/organization-projects';
import type { ProjectTypeOption } from '../components/forms/project-type-input/project-type-input';
import { dataBlockLabels } from './labels';
import { trendDown, trendSteady, trendUp } from './metrics';

const row = (
  name: string,
  type: string,
  targets: number,
  requests: string,
  schemaVersions: number,
  trend: readonly number[],
): OrganizationProject => ({
  id: name,
  name,
  href: `#/acme/${name}`,
  type,
  targets,
  requests,
  schemaVersions,
  trend,
});

/** The projects of `acme`, by requests, as Figma's Projects list draws them. */
export const organizationProjects: OrganizationProject[] = [
  row('storefront-api', 'Federation', 3, '3.4M', 41, trendUp),
  row('checkout-gateway', 'Federation', 4, '1.2M', 18, trendUp),
  row('checkout', 'Monolith', 3, '884K', 6, trendSteady),
  row('identity', 'Federation', 3, '412K', 9, trendUp),
  row('catalog', 'Schema stitching', 2, '240K', 3, trendDown),
  row('mobile-gateway', 'Federation', 9, '96.3K', 27, trendUp),
  row('payments', 'Monolith', 3, '71.1K', 2, trendSteady),
  row('search', 'Monolith', 2, '42.9K', 4, trendUp),
  row('partner-api', 'Federation', 3, '18.4K', 1, trendDown),
  row('notifications', 'Monolith', 2, '9.2K', 1, trendSteady),
  row('inventory', 'Schema stitching', 3, '5.1K', 0, trendSteady),
  row('billing', 'Monolith', 2, '2.5K', 1, trendDown),
  row('loyalty', 'Monolith', 1, '1.9K', 2, trendUp),
  row('reviews', 'Federation', 2, '1.1K', 3, trendSteady),
  row('shipping', 'Monolith', 2, '860', 0, trendDown),
  row('recommendations', 'Federation', 3, '412', 5, trendUp),
  row('internal-tools', 'Schema stitching', 1, '96', 0, trendSteady),
  row('sandbox', 'Federation', 1, '0', 0, []),
];

/** The six a member without access to the rest can open. */
export const organizationProjectsViewOnly = organizationProjects.filter(project =>
  [
    'storefront-api',
    'checkout-gateway',
    'checkout',
    'mobile-gateway',
    'search',
    'sandbox',
  ].includes(project.name),
);

export const organizationProjectsSort = [
  { value: 'requests', label: 'Requests' },
  { value: 'versions', label: 'Schema versions' },
  { value: 'name', label: 'Name' },
];

const plural = (count: number, one: string, many: string) => `${count} ${count === 1 ? one : many}`;

export const organizationProjectsLabels: OrganizationProjectsLabels = {
  title: 'Projects',
  period: 'last 7 days',
  searchPlaceholder: 'Find a project…',
  search: 'Find a project',
  clearSearch: 'Clear search',
  sort: label => `Sort: ${label}`,
  view: 'View',
  list: 'List',
  grid: 'Grid',
  columns: {
    project: 'Project',
    type: 'Type',
    targets: 'Targets',
    requests: 'Requests',
    versions: 'Schema versions',
  },
  trend: 'Requests over the last 7 days',
  cardType: project => `${project.type} · ${plural(project.targets, 'target', 'targets')}`,
  cardVersions: project =>
    `${plural(project.schemaVersions, 'schema version', 'schema versions')} in 7 days`,
  cardRequests: project => `${project.requests} requests in 7 days`,
  noMatch: search => `No project matches “${search}”.`,
  empty: {
    title: 'No projects yet',
    body: 'Create a project to publish a schema, run checks and report usage.',
    action: 'New project',
  },
  loadMore: 'Load more',
  block: dataBlockLabels('Projects'),
};

const about = 'A project is one GraphQL API, with its own targets, access and settings.';

export const projectsPage = {
  overline: 'Organization · Last 7 days',
  title: 'Projects',
  lede: {
    list: (count: number, organization: string) =>
      `${plural(count, 'project', 'projects')} in ${organization}. ${about}`,
    'none yet': (organization: string) => `${organization} has no projects yet. ${about}`,
    'couldn’t load': about,
    'view only': `6 projects you can open in acme. ${about}`,
  },
  newProject: 'New project',
  noPermission: 'You need the project:create permission to create a project.',
  showing: (shown: number, total: number) => `Showing ${shown} of ${total}`,
  total: (count: number) => plural(count, 'project', 'projects'),
};

/** A project's type as the Projects list names it. */
export const projectTypeNames = {
  FEDERATION: 'Federation',
  SINGLE: 'Monolith',
  STITCHING: 'Schema stitching',
};

export const projectTypes: ProjectTypeOption[] = [
  {
    value: 'monolith',
    label: 'Monolith',
    description: 'Single GraphQL schema developed as a monolith.',
  },
  {
    value: 'federation',
    label: 'Federation',
    description: 'Project developed according to the Apollo Federation specification.',
  },
  {
    value: 'stitching',
    label: 'Stitching',
    description: 'Project that stitches together multiple GraphQL APIs.',
  },
];

export const createProjectLabels = {
  title: 'Create a project',
  description:
    'A project represents one GraphQL API in your organization. Its schema lives in targets: a project starts with one, and you can add more at any time.',
  slug: 'Project slug',
  slugPlaceholder: 'my-project',
  slugHelp: 'Lowercase letters, numbers and dashes.',
  type: 'Project type',
  target: 'First target',
  targetHelp:
    'The first target in this project. Each target stands alone, with its own version of the schema, checks and usage. Name it for the stage you’ll publish to first, such as production, staging or development.',
  cancel: 'Cancel',
  submit: 'Create project',
  submitting: 'Creating…',
};

export const createProjectErrors = {
  slug: 'Project slug is already taken',
  target: 'Slug can only contain lowercase letters, numbers and dashes',
  failed: 'Failed to create project. Try again in a moment.',
};
