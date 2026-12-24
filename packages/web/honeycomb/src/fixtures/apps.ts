import type { StatusProps } from '@graphql-hive/honeycomb-primitives';
import type { AppRetireRuleValue } from '../components/blocks/apps/app-retire-rule';

/** What a deployment's row and its page say where there is no date, and about retiring it. */
export const appWords = {
  notYet: 'Not yet',
  never: 'Never',
  anonymous: 'anonymous',
  daysAgo: (days: number) => (days === 0 ? 'today' : days === 1 ? '1 day ago' : `${days} days ago`),
  needs: (ago: string, days: number) => `${ago}, needs ${days}`,
  needsDays: (ago: string, days: number) => `${ago}, needs ${days} days`,
  neverUsed: 'never',
};

export type AppDeploymentRow = {
  /** `app@version`. */
  id: string;
  app: string;
  version: string;
  status: 'pending' | 'active' | 'retired';
  /** When it was retired: "6 Nov". */
  retired?: string;
  created: string;
  published: string;
  lastUsed: string;
  /** Not used in the last 30 days, or never. */
  unused: boolean;
  operations: number;
};

type Drawn = [
  app: string,
  version: string,
  created: string,
  published: string,
  lastUsed: string,
  operations: number,
  retired?: string,
];

const deployment = ([app, version, created, published, lastUsed, operations, retired]: Drawn) =>
  ({
    id: `${app}@${version}`,
    app,
    version,
    status: retired ? 'retired' : published === 'Not yet' ? 'pending' : 'active',
    retired,
    created,
    published,
    lastUsed,
    unused: !retired && published !== 'Not yet' && /Never|^[3-9]\d+ days ago/.test(lastUsed),
    operations,
  }) satisfies AppDeploymentRow;

// The twelve deployments Figma draws, newest first.
const drawn: Drawn[] = [
  ['admin', '1.5.0', 'Today', 'Not yet', 'Never', 62],
  ['web-app', '4.12.0', '12 Nov', '12 Nov', '1 min ago', 148],
  ['ios', '2.8.0', '10 Nov', '10 Nov', '1 min ago', 96],
  ['android', '2.8.0', '10 Nov', '10 Nov', '2 min ago', 94],
  ['web-app', '4.11.3', '3 Nov', '3 Nov', '4 days ago', 146],
  ['web-app', '4.10.0', '20 Oct', '20 Oct', '6 Nov', 141, '6 Nov'],
  ['ios', '2.7.1', '14 Oct', '14 Oct', '2 min ago', 95],
  ['admin', '1.4.0', '2 Oct', '2 Oct', '3 hr ago', 61],
  ['android', '2.6.0', '1 Sep', '1 Sep', '41 days ago', 90],
  ['checkout-widget', '0.9.0', '20 Aug', '20 Aug', 'Never', 12],
  ['ios', '2.5.0', '4 Jul', '4 Jul', '52 days ago', 88],
  ['admin', '1.3.0', '28 Jun', '29 Jun', '2 Oct', 58, '3 Oct'],
];

const months = ['Jun', 'May', 'Apr', 'Mar', 'Feb', 'Jan'];
const apps = ['web-app', 'ios', 'android', 'admin', 'checkout-widget'];

// The 35 older deployments behind Load more: all retired, and invented.
const older = Array.from({ length: 35 }, (_, index): Drawn => {
  const app = apps[index % apps.length]!;
  const month = months[Math.floor(index / 6)]!;
  const day = 25 - (index % 6) * 4;
  return [
    app,
    `${app === 'web-app' ? 3 : app === 'ios' || app === 'android' ? 1 : 0}.${Math.max(0, 6 - Math.floor(index / 5))}.${index % 3}`,
    `${day} ${month}`,
    `${day} ${month}`,
    `${day + 1} ${months[Math.max(0, Math.floor(index / 6) - 1)]}`,
    40 + ((index * 13) % 90),
    `${day + 2} ${months[Math.max(0, Math.floor(index / 6) - 1)]}`,
  ];
});

/** Every deployment of the fixture target, newest first. */
export const appDeployments: AppDeploymentRow[] = [...drawn, ...older].map(deployment);

export const appStatusNames = { pending: 'Pending', active: 'Active', retired: 'Retired' };

export const appStatus = (row: AppDeploymentRow): { tone: StatusProps['tone']; label: string } =>
  row.status === 'retired'
    ? { tone: 'neutral', label: `Retired ${row.retired}` }
    : row.status === 'pending'
      ? { tone: 'warning', label: appStatusNames.pending }
      : { tone: 'success', label: appStatusNames.active };

export type AppsFilters = {
  /** Part of an app's name. */
  app: string;
  /** Any of `pending`, `active` and `retired`. None is all of them. */
  status: string[];
  /** Only the active deployments not used in 30 days, or never. */
  unused: boolean;
};

export const noAppsFilters: AppsFilters = { app: '', status: [], unused: false };

export const appsFiltered = (filters: AppsFilters): boolean =>
  filters.app !== '' || filters.status.length > 0 || filters.unused;

export const appsMatching = (
  filters: AppsFilters,
  rows: readonly AppDeploymentRow[] = appDeployments,
): AppDeploymentRow[] =>
  rows.filter(
    row =>
      row.app.includes(filters.app.trim()) &&
      (filters.status.length === 0 || filters.status.includes(row.status)) &&
      (!filters.unused || row.unused),
  );

export const appsText = {
  name: 'Apps',
  head: '9 active app deployments. Three unused for 30 days.',
  headFor: (active: number, unused: number) =>
    `${active} active app ${active === 1 ? 'deployment' : 'deployments'}. ${
      unused === 0 ? 'All used in the last 30 days.' : `${unused} unused for 30 days.`
    }`,
  lede: 'An app deployment is one version of an app and the operations it can send. Checks know which active deployments a change would break.',
  docs: 'How app deployments work',
  block: 'Apps',
  columns: {
    app: 'App',
    version: 'Version',
    status: 'Status',
    created: 'Created',
    published: 'Published',
    lastUsed: 'Last used',
    operations: 'Operations',
  },
  showing: (shown: number, all: number) => `Showing ${shown} of ${all} deployments`,
  loadMore: 'Load more',
  nothingMatches: 'No active deployments match this filter.',
  nothingMatchesAny: 'No deployments match this filter.',
  clear: 'Clear filters',
  filters: { app: 'App', status: 'Status', unused: 'Not used', usage: 'Last used' },
  statuses: [
    { value: 'pending', label: appStatusNames.pending },
    { value: 'active', label: appStatusNames.active },
    { value: 'retired', label: appStatusNames.retired },
  ],
  manyStatuses: (count: number) => `${count} statuses`,
  nothingListed: 'Nothing matches.',
  couldntLoad: 'This target’s app deployments couldn’t load.',
  empty: {
    title: 'No app deployments yet',
    text: 'An app deployment is one version of an app and the operations it can send. Create the first one with the CLI.',
    fileName: 'Command',
    copy: 'Copy',
    copied: 'Copied',
    command: [
      'hive app:create \\',
      '  --name "web-app" \\',
      '  --version "1.0.0" \\',
      '  --target "acme/storefront-api/production" \\',
      '  persisted-documents.json',
    ],
    commandFor: (target: string) => [
      'hive app:create \\',
      '  --name "web-app" \\',
      '  --version "1.0.0" \\',
      `  --target "${target}" \\`,
      '  persisted-documents.json',
    ],
  },
  noSchema: {
    title: 'production has no schema yet',
    titleFor: (target: string) => `${target} has no schema yet`,
    text: 'Operations are checked against the latest schema, so publish one before creating an app deployment.',
    action: 'Publish a schema',
  },
};

export const appRulesValue: AppRetireRuleValue = {
  enabled: true,
  logic: 'all',
  daysInactive: '30',
  daysSinceCreation: '3',
  trafficShare: '1',
  trafficDays: '30',
};

export const appRulesText = {
  overline: 'Apps',
  title: 'Rules',
  lede: 'When an app deployment on production can be retired.',
  ledeFor: (target: string) => `When an app deployment on ${target} can be retired.`,
  viewOnly:
    'You can see these rules but not change them. Ask someone who can modify this target’s settings.',
  rule: {
    title: 'Retiring a deployment',
    enabled: 'Protect deployments that are still in use',
    enabledHelp:
      'hive app:retire refuses a deployment that doesn’t meet these rules. Add --force to retire it anyway.',
    logic: 'A deployment can be retired when it meets',
    logics: { all: 'All rules', any: 'Any rule' },
    daysInactive: 'Days inactive, at least',
    daysSinceCreation: 'Days since creation, at least',
    trafficShare: 'Share of traffic, at most (%)',
    trafficDays: 'Over the past, days',
  },
  save: 'Save',
  status: {
    saved: 'All changes saved',
    unsaved: 'Unsaved changes',
    saving: 'Saving…',
    invalid: 'Fix the fields above to save',
  },
  errors: {
    days: 'A whole number, 0 or more.',
    share: 'From 0 to 100.',
    period: 'At least 1 day.',
  },
  saved: 'Saved the app rules',
  note: {
    title: 'Only about retiring',
    body: 'These rules guard hive app:retire. They never affect a check.',
    link: { children: 'Retire an app deployment', href: '#' },
  },
  failed: 'The app rules couldn’t load.',
  retry: 'Retry',
};
