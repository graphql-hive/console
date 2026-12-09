import type { ActivityFeedLabels } from '../components/blocks/activity-feed/activity-feed';
import type { AttentionEntry } from '../components/blocks/attention-list/attention-list';
import type {
  ActivityEntry,
  ActivityGroup,
} from '../components/navigation/activity-panel/activity-panel';
import { activityFor } from './activity';
import { attentionRows } from './attention';

export const activityPageFilters = ['all', 'needs attention', 'schema', 'alerts', 'org'] as const;

export type ActivityPageFilter = (typeof activityPageFilters)[number];

type Kind = 'schema' | 'alerts' | 'org';

export const activityFeedLabels: ActivityFeedLabels = {
  needsAttention: 'Needs attention',
  nothingNeedsAttention:
    'Nothing needs you. Failing checks, firing alerts and expiring tokens show up here.',
  nothingYet: 'Nothing yet. Schema publishes, checks and alerts in acme show up here.',
  // Figma draws no couldn't-load state for Activity: a stand-in.
  error: 'Couldn’t load the activity.',
  retry: 'Retry',
};

/** The wording of Figma's Activity page around the feed. */
export const activityPage = {
  overline: 'acme',
  title: 'Activity',
  lede: 'What happened across every project in acme, and who joined.',
  settings: 'Your Activity settings',
  filters: {
    'needs attention': 'Needs attention',
    schema: 'Schema',
    alerts: 'Alerts',
    org: 'Org',
  } satisfies Record<Exclude<ActivityPageFilter, 'all'>, string>,
  kind: 'Kind',
  off: {
    message: 'Alerts are off in your Activity settings, so only what needs attention shows here.',
    turnOn: 'Turn Alerts on',
  },
};

// The firing alert, the failing check and the token about to expire.
const attentionKinds: Kind[] = ['alerts', 'schema', 'org'];

const kinds: Record<string, Kind> = {
  'compose-failed': 'schema',
  'check-breaking': 'schema',
  published: 'schema',
  'proposal-approved': 'schema',
  'channel-failing': 'alerts',
  'alert-recovered': 'alerts',
  'member-joined': 'org',
  'channel-off': 'alerts',
};

const panel = activityFor('all', false);

const channel = panel.now.find(entry => entry.id === 'channel-failing');

const earlier: ActivityEntry = {
  id: 'channel-off',
  icon: 'broadcast',
  title: 'Hive turned On-call off',
  subtitle: 'acme · Channels · failing for 48 hours',
  time: '18 Nov',
  href: '#/acme/Channels',
};

const log: ActivityGroup[] = [
  ...panel.groups.map((group, index) => ({
    ...group,
    entries:
      index === 0 && channel
        ? [...group.entries, { ...channel, time: '09:12', status: undefined }]
        : group.entries,
  })),
  { label: 'Earlier', entries: [earlier] },
];

/** The page's content for a filter. One kind keeps only what needs attention of that kind. */
export function activityPageFor(filter: ActivityPageFilter): {
  attention: AttentionEntry[];
  groups: ActivityGroup[];
} {
  if (filter === 'all' || filter === 'needs attention') {
    return { attention: attentionRows, groups: filter === 'all' ? log : [] };
  }
  return {
    attention: attentionRows.filter((_, index) => attentionKinds[index] === filter),
    groups: log.map(group => ({
      ...group,
      entries: group.entries.filter(entry => kinds[entry.id] === filter),
    })),
  };
}
