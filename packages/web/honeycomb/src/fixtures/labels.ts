import type { ToastLabels } from '@graphql-hive/honeycomb-primitives';
import type { BarsBlockLabels } from '../components/blocks/bars-block/bars-block';
import type { DataBlockLabels } from '../components/blocks/block/data-block';
import type { LatencyBlockLabels } from '../components/blocks/insights/latency-block';
import type { OperationBlockLabels } from '../components/blocks/insights/operation-block';
import type { RequestsBlockLabels } from '../components/blocks/insights/requests-block';
import type { StatsBlockLabels } from '../components/blocks/insights/stats-block';
import type { NoAccessBlockLabels } from '../components/blocks/no-access-block/no-access-block';
import type { TableBlockLabels } from '../components/blocks/table-block/table-block';
import type { DateRangeCalendarLabels } from '../components/filters/date-range-calendar/date-range-calendar';
import type { DateRangeMenuLabels } from '../components/filters/date-range-menu/date-range-menu';
import type { FilterRowLabels } from '../components/filters/filter-row/filter-row';
import type { ShortcutsListLabels } from '../components/floating/shortcuts-list/shortcuts-list';
import type { ActivityPanelLabels } from '../components/navigation/activity-panel/activity-panel';
import type { CommandMenuLabels } from '../components/navigation/command-menu/command-menu';
import type { FeedbackFormLabels } from '../components/navigation/feedback-panel/feedback-form';
import type { NavigatorLabels } from '../components/navigation/navigator/navigator';
import type { NavigatorPinsLabels } from '../components/navigation/navigator/pins';
import type { PageToolbarLabels } from '../components/navigation/page-toolbar/page-toolbar';
import type { PinButtonLabels } from '../components/navigation/pin-button/pin-button';
import type { SidebarLabels } from '../components/navigation/sidebar/sidebar';
import type { UserMenuLabels } from '../components/navigation/user-menu/user-menu';

// The wording the previews, flows and screens pass. Components hold none of their own.

const pins = (count: number, one: string, many: string) => (count === 1 ? one : many);

export const dismissLabel = 'Dismiss';
export const newLabel = 'New';
export const closeLabel = 'Close';
export const clearLabel = 'Clear';
export const feedbackTitle = 'Feedback';
export const chooseOrganizationLabel = 'Choose organization';

export const toastLabels: ToastLabels = { region: 'Notifications', dismiss: 'Dismiss' };

export const shortcutsListLabels: ShortcutsListLabels = {
  title: 'Keyboard shortcuts',
  closeKey: 'esc',
  then: 'then',
};

export const sidebarLabels: SidebarLabels = {
  collapse: 'Collapse sidebar',
  expand: 'Expand sidebar',
};

export const pageToolbarLabels: PageToolbarLabels = {
  toolbar: 'Page',
  copyLink: 'Copy link',
  linkCopied: 'Link copied',
};

export const pinButtonLabels: PinButtonLabels = {
  pin: 'Pin page',
  unpin: 'Unpin',
  ungrouped: 'Ungrouped',
  pinned: 'Pinned',
  pinnedTo: group => `Pinned to ${group}`,
  change: 'Change',
  chooseGroup: page => `Pin ${page} to a group`,
  filterPlaceholder: page => `Pin “${page}” to…`,
  clearFilter: clearLabel,
  groups: 'Groups',
  pinnedHere: 'Pinned here',
  newGroup: 'New group…',
  nameNewGroup: 'Name the new group',
  newGroupPlaceholder: 'Group name',
};

export const userMenuLabels: UserMenuLabels = {
  switchOrganization: 'Switch organization',
  createOrganization: 'Create organization',
  scheduleMeeting: 'Schedule a meeting',
  profileSettings: 'Profile settings',
  theme: 'Theme',
  themes: { light: 'Light', dark: 'Dark', system: 'System' },
  documentation: 'Documentation',
  support: 'Support',
  statusPage: 'Status page',
  manageInstance: 'Manage Instance',
  leaveOrganization: 'Leave organization',
  logOut: 'Log out',
};

export const feedbackFormLabels: FeedbackFormLabels = {
  prompt: 'Tell The Guild what to fix or build next. We read every message.',
  kind: 'Kind of feedback',
  kinds: { idea: 'Idea', problem: 'Problem', praise: 'Praise' },
  message: 'Your feedback',
  messagePlaceholder: 'What would make Hive better for you?',
  includePage: 'Include the page you’re on',
  send: 'Send feedback',
  sending: 'Sending…',
  tryAgain: 'Try again',
  error: 'Couldn’t send. Your text is kept, so try again.',
  replyTo: email => `We’ll reply to ${email}`,
  publicPrompt: 'Prefer it public?',
  publicIssue: 'Open as a GitHub issue',
  sent: 'Thanks. Your feedback is on its way to The Guild.',
  sendMore: 'Send more',
  selfHosted:
    'Tell us what to fix or build next. Message us in your shared Slack channel if you’re an Enterprise customer, or open an issue on GitHub.',
  openIssue: 'Open an issue on GitHub',
};

export const activityPanelLabels: ActivityPanelLabels = {
  title: 'Activity',
  moreActions: 'More actions',
  markAllSeen: 'Mark all as seen',
  settings: 'Activity settings',
  filter: 'Show',
  filters: {
    all: 'All',
    'needs attention': 'Needs attention',
    schema: 'Schema',
    org: 'Org',
  },
  rightNow: 'Right now',
  off: {
    title: filter => `${filter} is off`,
    body: 'You turned it off in your Activity settings. Only what needs attention shows here.',
    turnOn: filter => `Turn ${filter} on`,
  },
  nothingNeedsAttention: {
    title: 'Nothing needs attention',
    body: 'Firing alerts, failed checks and usage limits show up here until they’re resolved.',
  },
  nothingYet: {
    title: 'Nothing yet',
    body: organization => `Schema publishes, checks and alerts in ${organization} show up here.`,
  },
  hints: { move: 'move', open: 'open', close: 'close' },
  whatsNew: 'What’s new',
};

export const commandMenuLabels: CommandMenuLabels = {
  search: 'Search',
  placeholder: 'Jump to a pin, page, project, target or graph',
  tabs: 'Show',
  results: 'Results',
  copyLink: 'Copy link',
  linkCopied: 'Link copied',
  pin: 'Pin',
  unpin: 'Unpin',
  nothingMatches: {
    title: query => `Nothing matches “${query}”`,
    body: 'Check the spelling, or try the name of a project, target, graph or page. Search looks in this organization only.',
  },
  noPins: {
    title: 'No pins yet',
    body: 'Pin a page from its toolbar, or a project, target or graph from its row here, and it shows up in this list. Type to search this organization.',
  },
  hints: { navigate: 'navigate', open: 'open', actions: 'actions', close: 'close' },
};

export const navigatorLabels: NavigatorLabels = {
  navigator: 'Navigator',
  organizationButton: name => `Organization: ${name}. Switch organization`,
  overview: name => `${name} overview`,
  pin: name => `Pin ${name}`,
  projects: {
    title: 'Projects',
    docs: 'What’s a project?',
    empty: {
      title: 'No projects yet',
      body: 'A project is one GraphQL API. Create one to get targets for production, staging and development.',
    },
    create: 'Create project',
    all: 'All projects',
  },
  targets: {
    title: 'Targets',
    docs: 'What’s a target?',
    list: project => `Targets of ${project}`,
    empty: {
      title: 'Targets appear here',
      body: 'Each project starts with production, staging and development.',
    },
  },
  graphs: {
    title: 'Graphs',
    docs: 'What’s a graph?',
    list: target => `Graphs of ${target}`,
    empty: {
      title: 'Graphs appear here',
      body: 'A graph is the schema published to a target.',
    },
  },
  pinned: 'Pinned',
  hints: {
    move: 'move',
    column: 'column',
    open: 'open',
    close: 'close',
    switch: 'switch',
    back: 'back',
    unpin: 'unpin',
    searchEverything: 'search everything',
  },
  organizations: {
    find: 'Find an organization',
    clear: clearLabel,
    list: 'Organizations',
    noMatch: query => `No organization matches “${query}”.`,
    create: 'Create organization',
  },
};

export const navigatorPinsLabels: NavigatorPinsLabels = {
  title: 'Pinned',
  back: 'Pinned. Back to places',
  ungrouped: 'Ungrouped',
  nothingPinned: {
    title: 'Nothing pinned yet',
    body: 'Pin any page with the pin button in the toolbar, or hover a project, target or graph in the Navigator. Pins are personal to you and this organization.',
  },
  showBy: 'Show by',
  showByOptions: { groups: 'Groups', project: 'Project', target: 'Target' },
  newGroup: 'New group',
  newGroupDisabled: 'Groups are edited in Show by Groups',
  nameNewGroup: 'Name the new group',
  dragPinsHere: 'Drag pins here',
  moveHint: 'Press Alt and Up or Down to move.',
  moved: (pin, place, total, group) => `${pin} moved to ${place} of ${total} in ${group}`,
  movedGroup: (group, place, total) => `${group} moved to ${place} of ${total}`,
  linkCopied: 'Link copied',
  copyLink: pin => `Copy link to ${pin}`,
  unpin: pin => `Unpin ${pin}`,
  groupActions: group => `${group} actions`,
  rename: 'Rename',
  renameGroup: group => `Rename ${group}`,
  share: {
    label: 'Share with team',
    subtitle: 'Teammates see a live, read-only copy',
    note: 'Later',
  },
  deleteGroup: 'Delete group',
  deleteGroupSubtitle: count =>
    count === 0 ? 'It has no pins' : `Also removes its ${count} ${pins(count, 'pin', 'pins')}`,
  deleteDialog: {
    title: group => `Delete ${group}?`,
    body: count =>
      count === 0
        ? 'The group is empty, so no pins are removed.'
        : `Its ${count} ${pins(count, 'pin is', 'pins are')} removed with it. The pages themselves stay where they are.`,
    cancel: 'Cancel',
    confirm: 'Delete group',
  },
};

export const filterRowLabels: FilterRowLabels = {
  row: 'Filters',
  filter: 'Filter',
  remove: name => `Remove the ${name} filter`,
};

export const dateRangeCalendarLabels: DateRangeCalendarLabels = {
  calendar: 'Date range',
  previous: 'Previous month',
  next: 'Next month',
};

export const dateRangeMenuLabels: DateRangeMenuLabels = {
  title: 'Custom range',
  from: 'From',
  to: 'To',
  apply: 'Apply range',
  pickOnCalendar: field => `Pick ${field} on a calendar`,
  ranges: 'Ranges',
};

export const saveFilterLabels = {
  save: { title: 'Save this filter', labels: { cancel: 'Cancel', submit: 'Save filter' } },
  update: {
    title: (name: string) => `Update \u201c${name}\u201d?`,
    description: 'It will use the filters and date range on this page.',
    labels: { cancel: 'Cancel', submit: 'Update' },
  },
  name: 'Name',
  nameTaken: 'You already have a saved filter with this name.',
  visibility: 'Who can see it',
  action: 'Save filter',
  updateAction: 'Update',
  mine: 'My saved filters',
  shared: 'Shared saved filters',
  empty: 'No saved filters yet',
};

export const blockLabels = {
  edit: (block: string) => `Edit the ${block} block`,
  more: (block: string) => `More actions for ${block}`,
  cardStyle: 'Card style',
};

export const cardStyleOptions = [
  { value: 'open', label: 'Open' },
  { value: 'panel', label: 'Panel' },
  { value: 'tray', label: 'Tray' },
];

/** The wording every block that loads data shares, for a block with this name. */
export const dataBlockLabels = (block: string): DataBlockLabels => ({
  edit: blockLabels.edit(block),
  cardStyle: blockLabels.cardStyle,
  open: 'Open',
  panel: 'Panel',
  tray: 'Tray',
  error: 'Couldn’t load this block.',
  retry: 'Retry',
  noAccess:
    'You need the View project permission to see this block. An organization admin can add it to your role.',
});

export const checkGraphMenuLabels = { contracts: 'Contracts' };

export const resourcePickerLabels = { retry: 'Retry' };

export const accessFinderLabels = {
  finder: 'Add access',
  add: 'Add',
  cancel: 'Cancel',
  back: 'Back a step',
  clear: 'Clear',
  find: (thing: string) => `Find a ${thing}`,
  all: {
    targets: 'All targets, and any created later',
    subgraphs: 'All subgraphs, and any published later',
    services: 'All services, and any published later',
  },
  none: (thing: string, typed: string) => `No ${thing} matches “${typed}”.`,
};

export const noAccessBlockLabels: Record<'viewBilling' | 'updateBilling', NoAccessBlockLabels> = {
  viewBilling: {
    title: 'Subscription',
    message:
      'You need the View billing permission to see this organization’s plan, usage and invoices. An organization admin can add it to your role.',
  },
  updateBilling: {
    title: 'Manage subscription',
    message:
      'You need the Update billing permission to change this organization’s plan, volume or payment method. An organization admin can add it to your role.',
  },
};

export const statsBlockLabels = (title: string): StatsBlockLabels => ({
  ...dataBlockLabels(title),
  title,
});

export const requestsBlockLabels = (title = 'Requests over time'): RequestsBlockLabels => ({
  ...dataBlockLabels(title),
  title,
  unit: 'Count',
  units: { requests: 'Requests', minute: 'Per minute' },
  view: 'Chart',
  views: { line: 'Line', bars: 'Bars' },
  noData: 'No operations matched this filter in the last 7 days.',
  editFilter: 'Edit filter and range',
});

const noFilterMatch = {
  text: 'No operations matched this filter in the last 7 days.',
  editFilter: 'Edit filter and range',
};

export const latencyBlockLabels = (title = 'Latency'): LatencyBlockLabels => ({
  ...dataBlockLabels(title),
  title,
  view: 'Chart',
  views: { line: 'Line', histogram: 'Histogram', heatmap: 'Heatmap' },
  descriptions: {
    line: 'How long operations took, by percentile. p99 is the slowest 1 in 100 requests, where users notice first.',
    histogram:
      'How many requests fell in each latency range, across every operation shown. Most finish in under half a second; the tail on the right is what p95 and p99 measure.',
    heatmap:
      'When requests were slow, across every operation shown. Each cell is six hours by a latency range; a lit cell high above the usual band is a rogue request or burst.',
  },
  noData: noFilterMatch.text,
  editFilter: noFilterMatch.editFilter,
});

export const barsBlockLabels = (
  title: string,
  wording: Pick<BarsBlockLabels, 'description' | 'empty'> = {},
): BarsBlockLabels => ({ ...dataBlockLabels(title), title, ...wording });

export const clientsBlockLabels = barsBlockLabels('Clients', {
  description:
    'Share of requests by client name. Send a name and version with each request to tell them apart.',
  empty: 'No clients reported operations in the last 7 days.',
});

export const clientsGrouping = {
  label: 'Group by',
  options: [
    { value: 'clients', label: 'Clients' },
    { value: 'versions', label: 'Versions' },
  ],
};

export const versionsBlockLabels = barsBlockLabels('Versions', {
  description:
    'Share of this client’s requests by version. Old versions still calling are the ones a breaking change would hit.',
});

export const tableBlockLabels = (
  title: string,
  wording: Pick<TableBlockLabels, 'table' | 'description' | 'none' | 'editFilter'> = {},
): TableBlockLabels => ({ ...dataBlockLabels(title), title, ...wording });

export const operationsBlockLabels = tableBlockLabels('Operations', {
  description:
    'Sorted by requests. Impact is requests × p95, so it ranks what’s worth making faster. Click a row to see its clients, latency and the fields it touches.',
  none: noFilterMatch.text,
  editFilter: noFilterMatch.editFilter,
});

export const clientOperationsBlockLabels = tableBlockLabels('Operations', {
  table: 'Operations storefront-web sent',
  description:
    'Every operation storefront-web sent in this range. Open one to see its latency and who else sends it.',
});

export const savedFiltersBlockLabels = tableBlockLabels('Filters', {
  table: 'Saved filters',
  description:
    'Open a row to change what it filters. New filters are saved from the Insights page.',
});

export const operationBlockLabels = (title = 'Operation'): OperationBlockLabels => ({
  ...dataBlockLabels(title),
  title,
});

export const showMore = {
  showing: (shown: number, total: number) => `Showing ${shown} of ${total}`,
  more: (count: number) => `Show ${count} more`,
};

/** The wording of Figma's Not here, by kind. */
export const notHereText = {
  page: {
    title: 'This page isn’t here.',
    lede: 'Nothing lives at this address. The link may be old or mistyped.',
    actions: ['Go back'],
  },
  organization: {
    title: 'This organization isn’t here.',
    lede: 'There is no organization called acme-labs, or you aren’t a member of it. Choose one of yours, or ask an owner there to invite you.',
    actions: ['Switch organization'],
  },
  project: {
    title: 'This project isn’t here.',
    lede: 'acme has no project called checkout, or your role can’t see it. An organization admin can tell you which.',
    actions: ['All projects'],
  },
  target: {
    title: 'This target isn’t here.',
    lede: 'storefront-api has no target called canary, or your role can’t see it. An organization admin can tell you which.',
    actions: ['Project overview'],
  },
  error: {
    title: 'Something went wrong.',
    lede: 'This page hit an error and couldn’t finish. The Hive team was told automatically, so there is nothing you need to send.',
    actions: ['Reload page', 'Contact support', 'Sign out'],
  },
  'request failed': {
    title: 'Something went wrong.',
    lede: 'Hive couldn’t load this page. The Hive team was told automatically. If you contact support, the error ID lets them find what happened.',
    actions: ['Try again', 'Open a support ticket', 'Sign out'],
  },
} as const;

export const notHereErrorId = {
  label: 'Error ID',
  value: '3f9a6c1e-52b7-4d0a-8e41-7c2b9d5f0a16',
  copy: 'Copy',
  copied: 'Copied',
};

/** The wording of Figma's Audit log export panel. */
export const auditExportLabels = {
  title: 'Export audit log',
  subtitle: (organization: string) => `A CSV of every recorded action in ${organization}.`,
  range: 'Range',
  ranges: [
    { value: '7d', label: '7d' },
    { value: '30d', label: '30d' },
    { value: 'month', label: 'This month' },
    { value: 'custom', label: 'Custom' },
  ],
  from: 'From',
  to: 'To',
  hint: 'We’ll also email you the link.',
  dateMissing: 'Enter a date.',
  pickOnCalendar: (field: string) => `Pick ${field} on a calendar`,
  labels: { cancel: 'Cancel', submit: 'Export CSV' },
};

export const blockEditorText = {
  title: 'Edit block',
  subtitle: 'Changes apply to this block only.',
  fields: { title: 'Title', target: 'Target' },
  titleMissing: 'Enter a title.',
  targets: 'Targets',
  targetOptions: [
    'acme / production',
    'acme / staging',
    'acme / development',
    'storefront-api / production',
    'storefront-api / staging',
    'inventory / production',
    'inventory / staging',
  ].map(value => ({ value, label: value })),
  findTarget: 'Find a target',
  clearSearch: 'Clear search',
  noTarget: 'No target matches.',
  savedFilters: 'Saved filters',
  savedFilterNames: ['Checkout', 'Mobile clients', 'Slow operations'],
  noSavedFilters: 'No saved filters yet',
  range: 'Range',
  ranges: [
    { value: '1h', label: '1h' },
    { value: '7d', label: '7d' },
    { value: '30d', label: '30d' },
    { value: '90d', label: '90d' },
  ],
  filter: 'Saved filter',
  savedOn: (target: string, operations: number) =>
    `Saved filter on ${target} · ${operations} operations`,
  savedHint: 'Edits to the saved filter in Insights show up here too.',
  openInInsights: 'Open in Insights',
  labels: { cancel: 'Cancel', submit: 'Save' },
};

export const blockPickerText = {
  add: 'Add block',
  swapFor: (block: string) => `Swap ${block} for…`,
  scope: 'Scope',
  scopes: [
    { value: 'all', label: 'All' },
    { value: 'organization', label: 'Organization' },
    { value: 'project', label: 'Project' },
    { value: 'target', label: 'Target' },
    { value: 'saved', label: 'Saved filters' },
  ],
  search: 'Search blocks',
  clearSearch: 'Clear search',
  empty: { title: 'No block matches', body: 'Try another word or another scope.' },
  size: 'Size',
  nothingToSet: 'Nothing to set',
  preview: (size: string) => `Preview · ${size}`,
  addNote: 'Goes in a new row at the bottom. Drag it anywhere afterwards.',
  swapNote: (block: string, row: number) =>
    `Takes ${block}${block.endsWith('s') ? '’' : '’s'} place in row ${row}.`,
  lastRange: {
    '1h': 'last hour',
    '7d': 'last 7 days',
    '30d': 'last 30 days',
    '90d': 'last 90 days',
  } as Record<string, string>,
  addLabels: { list: 'Blocks', cancel: 'Cancel', confirm: 'Add block' },
  swapLabels: { list: 'Blocks', cancel: 'Cancel', confirm: 'Swap block' },
  addHints: { move: 'move', confirm: 'add', close: 'close' },
  swapHints: { move: 'move', confirm: 'swap', close: 'close' },
};

export const orgDashboardText = {
  overline: 'Organization',
  title: 'Dashboard',
  lede: 'Two projects need you. The other two are quiet.',
  newProject: 'New project',
  goesHere: (block: string) => `The ${block} block goes here.`,
};

export const sheetLabels = { close: 'Close', closeKey: 'esc' };

export const runSheetLabels = { ...sheetLabels, openInLab: 'Open in Lab' };

export const pageFocusLabels = { logo: 'Hive' };

export const pageFocusText = { back: 'Back to sign in', signOut: 'Sign out' };

export const entryBrand = {
  logoLabel: 'Hive',
  title: 'Open-source GraphQL management platform',
  body: 'Prevent breaking changes, monitor the performance of your GraphQL API, and manage your API gateway.',
  links: [
    { label: 'Documentation', href: '#' },
    { label: 'GitHub', href: '#' },
  ],
};

export const dashboardLabels = {
  move: (name: string) => `Move ${name}`,
  moveHint: 'Drag, or use the arrow keys.',
  moved: (name: string, position: number, total: number) => `${name}, ${position} of ${total}`,
};

export const dashboardText = {
  add: 'Add block',
  edit: 'Edit layout',
  done: 'Done',
  reset: 'Reset to default',
  undo: 'Undo',
  swap: 'Swap block',
  editFilter: 'Edit filter and range',
  openInInsights: 'Open in Insights',
  size: 'Size',
  remove: 'Remove',
};

export const dashboardSizeOptions = [
  { value: 's', label: 'Small' },
  { value: 'm', label: 'Medium' },
  { value: 'l', label: 'Large' },
  { value: 'full', label: 'Full' },
];

const slugField = { field: 'Slug', save: 'Save' };

/** Figma's three slug blocks: the same block with each scope's wording. */
export const slugBlockLabels = {
  organization: {
    ...slugField,
    title: 'Organization slug',
    description:
      'This organization’s place in every Hive Console URL. Changing it breaks existing links, and CLI commands that name the organization.',
    viewOnly: 'View only. Changing the slug needs the Update organization slug permission.',
  },
  project: {
    ...slugField,
    title: 'Project slug',
    description:
      'This project’s place in Hive Console URLs and in CLI commands. Changing it breaks existing links.',
    viewOnly: 'View only. Changing the slug needs the Modify project settings permission.',
  },
  target: {
    ...slugField,
    title: 'Target slug',
    description:
      'This target’s place in Hive Console URLs and in CLI commands. Changing it breaks existing links.',
    viewOnly: 'View only. Changing the slug needs the Modify settings permission on this target.',
  },
};

export const slugBlockValues = {
  organization: 'acme',
  project: 'storefront-api',
  target: 'production',
};

export const idBlockLabels = {
  title: 'Organization ID',
  copy: 'Copy organization ID',
  copied: 'Copied',
};

export const plural = (count: number, one: string) => `${count} ${one}${count === 1 ? '' : 's'}`;

const numbers = ['no', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine'];

/** "two" for 2, and the digits from ten on. */
export const numberWord = (count: number) => numbers[count] ?? String(count);

export const capital = (text: string) => text.charAt(0).toUpperCase() + text.slice(1);

/** The words the date formatters and the mappers put around a moment. */
export const timeWords = {
  today: 'Today',
  yesterday: 'Yesterday',
  never: 'Never',
  ago: (count: number, unit: 'year' | 'month' | 'day' | 'hour' | 'minute') =>
    `${plural(count, unit)} ago`,
  todayAt: (time: string) => `Today ${time}`,
};

export const planNames = { HOBBY: 'Hobby', PRO: 'Pro', ENTERPRISE: 'Enterprise' };

/** "↑ 13.1%": which way a number moved, and by how much. */
export const movedWords = {
  by: (rose: boolean, amount: string) => `${rose ? '↑' : '↓'} ${amount}`,
  points: (amount: string) => `${amount} pts`,
};
