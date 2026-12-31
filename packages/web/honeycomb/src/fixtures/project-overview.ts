import type {
  ProjectTarget,
  ProjectTargetsLabels,
} from '../components/blocks/project-targets/project-targets';
import { dataBlockLabels } from './labels';
import { trendDown, trendSteady, trendUp } from './metrics';

type Check = ProjectTarget['check'];

const passed: Check = { tone: 'success', label: 'Passed' };
const failed: Check = { tone: 'danger', label: 'Failed' };
const approved: Check = { tone: 'success', label: 'Approved' };
const quiet: Check = { tone: 'neutral', label: 'None in 30 days' };
const never: Check = { tone: 'neutral', label: 'None yet' };

/** What a target's latest check came to, and who published it when. */
export const projectOverviewWords = {
  checks: { passed, failed, approved, quiet, never },
  published: (when: string, author: string | undefined) =>
    [when, author].filter(Boolean).join(' · '),
};

const project = 'storefront-api';

const row = (
  name: string,
  version: string | undefined,
  published: string | undefined,
  units: number | undefined,
  requests: string,
  check: Check,
  trend: readonly number[] = trendUp,
): ProjectTarget => ({
  id: name,
  name,
  href: `#/acme/${project}/${name}`,
  version,
  published,
  units,
  requests,
  trend: requests === '0' ? [] : trend,
  check,
});

/** The three targets of Figma's main screen, by the latest publish. */
export const projectTargets: ProjectTarget[] = [
  row('development', 'a91c0e4', '12 min ago · Mira', 15, '1.2K', passed),
  row('staging', '7d22b9f', '2 h ago · Kai', 15, '36.0K', passed),
  row('production', '8f3a2c1', 'Today 14:02 · Nadia', 14, '3.4M', passed),
];

/** A project with 24 targets: Figma's first twelve, then older ones for Load more. */
export const projectTargetsMany: ProjectTarget[] = [
  projectTargets[0]!,
  row('preview-412', 'c52d8e0', '40 min ago · Tomas', 15, '48', failed, trendSteady),
  projectTargets[1]!,
  projectTargets[2]!,
  row('canary', '8f3a2c1', 'Yesterday · Nadia', 14, '71.1K', passed),
  row('qa', '4d0a91c', '2 days ago · Priya', 14, '2.5K', approved, trendSteady),
  row('preview-409', '90fe12a', '3 days ago · Marco', 14, '0', passed),
  row('perf', '1ab7f44', '1 week ago · Kai', 13, '212', quiet, trendDown),
  row('preview-407', 'b07e1d3', '2 weeks ago · Tomas', 13, '12', quiet, trendDown),
  row('sandbox', 'e4410aa', '3 weeks ago · Mira', 13, '0', quiet),
  row('load-test', '19c7f52', '1 month ago · Kai', 13, '0', quiet),
  row('demo', undefined, undefined, undefined, '0', never),
  row('preview-402', '5c1e9d7', '1 month ago · Tomas', 13, '0', quiet),
  row('preview-398', '2f8b6a0', '1 month ago · Marco', 13, '0', quiet),
  row('partner-sandbox', 'd93c4e1', '2 months ago · Priya', 12, '96', quiet, trendSteady),
  row('preview-391', '7a0f3c2', '2 months ago · Tomas', 12, '0', quiet),
  row('staging-eu', '63be8d4', '2 months ago · Kai', 12, '860', quiet, trendDown),
  row('preview-384', 'c18a7f9', '3 months ago · Mira', 12, '0', quiet),
  row('migration-test', '0e5d2b6', '3 months ago · Nadia', 11, '0', quiet),
  row('preview-377', '9b4c1a3', '4 months ago · Marco', 11, '0', quiet),
  row('training', 'f27e8c5', '5 months ago · Priya', 11, '0', quiet),
  row('preview-365', '4a6d0e8', '6 months ago · Tomas', 10, '0', quiet),
  row('archive-2025', 'be31f7a', '11 months ago · Kai', 9, '0', quiet),
  row('scratch', undefined, undefined, undefined, '0', never),
];

/** A Monolith has no subgraphs to count. */
export const projectTargetsMonolith: ProjectTarget[] = projectTargets.map(target => ({
  ...target,
  units: undefined,
}));

/** A Stitching project counts services where a Federation project counts subgraphs. */
export const projectTargetsStitching: ProjectTarget[] = projectTargets.map(target => ({
  ...target,
  units: 6,
}));

/** A project that was just created: one target, nothing published to it. */
export const projectTargetsNew: ProjectTarget[] = [
  row('production', undefined, undefined, undefined, '0', never),
];

export const projectTargetsSort = [
  { value: 'published', label: 'Published' },
  { value: 'requests', label: 'Requests' },
  { value: 'name', label: 'Name' },
];

const plural = (count: number, one: string, many: string) => `${count} ${count === 1 ? one : many}`;

const labels = (units: string, one: string, many: string): ProjectTargetsLabels => ({
  title: 'Targets',
  period: 'last 7 days',
  searchPlaceholder: 'Find a target…',
  search: 'Find a target',
  clearSearch: 'Clear search',
  sort: label => `Sort: ${label}`,
  view: 'View',
  list: 'List',
  grid: 'Grid',
  columns: {
    target: 'Target',
    version: 'Version',
    published: 'Published',
    units,
    requests: 'Requests',
    check: 'Latest check',
  },
  trend: 'Requests over the last 7 days',
  noVersion: '—',
  noSchema: 'No schema yet',
  cardUnits: count => plural(count, one, many),
  cardRequests: target => `${target.requests} requests in 7 days`,
  noMatch: search => `No target matches “${search}”.`,
  loadMore: 'Load more',
  block: dataBlockLabels('Targets'),
});

export const projectTargetsLabels = {
  subgraphs: labels('Subgraphs', 'subgraph', 'subgraphs'),
  services: labels('Services', 'service', 'services'),
};

const pick = 'Pick a target to see its schema, checks and traffic.';
const docs = 'https://the-guild.dev/graphql/hive/docs/management/projects';

const notes = {
  project: {
    tone: 'accent',
    title: 'What’s a project?',
    body: 'One GraphQL API, whether it’s a monolith, a federated supergraph or stitched schemas. Members can be set per project.',
    link: { children: 'Projects and targets', href: docs, target: '_blank', rel: 'noreferrer' },
  },
  federation: {
    tone: 'neutral',
    title: 'Federation',
    body: 'Each subgraph publishes on its own. Hive composes them and only promotes a supergraph that composes cleanly.',
    link: {
      children: 'How composition works',
      href: 'https://the-guild.dev/graphql/hive/docs/schema-registry#composition',
      target: '_blank',
      rel: 'noreferrer',
    },
  },
  notifications: {
    tone: 'neutral',
    title: 'Notifications',
    body: 'Alerts from this project go to Slack #api-alerts. Nothing fired this week.',
    link: { kind: 'internal', children: 'Notification channels', href: '#/acme/notifications' },
  },
  alerts: {
    tone: 'neutral',
    title: 'Alerts',
    body: 'No alert rules yet. Add one to hear about schema changes in this project.',
    link: { kind: 'internal', children: 'Manage alerts', href: '#/acme/notifications' },
  },
  numbers: {
    tone: 'neutral',
    title: 'Numbers',
    body: 'Traffic, latency and checks live in each target. To watch them from here, add blocks to the org dashboard.',
    link: { kind: 'internal', children: 'Open the dashboard', href: '#/acme' },
  },
} as const;

const newProject = {
  ...notes.project,
  body: 'One GraphQL API, whether it’s a monolith, a federated supergraph or stitched schemas. Members and alerts can be set per project.',
};

/** The wording of the Project overview page, for each kind of project Figma draws. */
export const projectOverview = {
  overline: 'Project',
  newTarget: 'New target',
  createTarget: {
    labels: {
      title: 'Create a target',
      description:
        'A target is a stage of this project, such as staging or development. Each target stands alone, with its own version of the schema, checks and usage.',
      slug: 'Target slug',
      slugPlaceholder: 'my-target',
      slugHelp: 'Lowercase letters, numbers and dashes.',
      cancel: 'Cancel',
      submit: 'Create target',
      submitting: 'Creating…',
    },
    // The API's own message: target-store.ts.
    taken: 'Target slug is already taken',
    failed: 'Failed to create target. Try again in a moment.',
    created: 'Target created',
    createdDescription: (slug: string) => `Your target "${slug}" has been created`,
  },
  noPermission: 'You need the target:create permission to create a target.',
  showing: (shown: number, total: number) => `Showing ${shown} of ${total}`,
  legacy: {
    text: 'This project uses Legacy v1 composition. Move to Native for the recommended composition.',
    action: 'Open Composition',
  },
  heads: {
    federation: {
      title: project,
      lede: (targets: number) => `A federated graph running in ${targets} targets. ${pick}`,
    },
    monolith: {
      title: 'checkout',
      lede: (targets: number) => `A monolith running in ${targets} targets. ${pick}`,
    },
    stitching: {
      title: 'catalog',
      lede: (targets: number) => `A stitched graph running in ${targets} targets. ${pick}`,
    },
    new: {
      title: 'warehouse',
      lede: () =>
        'A monolith with one target, production. Publish a schema to it and its history, checks and traffic show up here.',
    },
  },
  notes: {
    federation: [notes.project, notes.federation, notes.notifications, notes.numbers],
    monolith: [notes.project, notes.notifications, notes.numbers],
    stitching: [notes.project, notes.notifications, notes.numbers],
    new: [newProject, notes.alerts, notes.numbers],
  },
};
