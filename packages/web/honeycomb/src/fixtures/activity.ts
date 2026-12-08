import type {
  ActivityEntry,
  ActivityFilter,
  ActivityGroup,
} from '../components/navigation/activity-panel/activity-panel';
import type { PinnedPage } from './pins';

type Logged = ActivityEntry & { kind: 'schema' | 'org'; attention?: boolean };

const failing = { tone: 'danger', label: 'Failing' } as const;

/** What is still true right now, as Figma's Activity panel lists it. */
export const rightNow: ActivityEntry[] = [
  {
    id: 'alert-firing',
    icon: 'bell',
    title: 'p95 latency alert is firing',
    subtitle: 'storefront-api / production · above 500 ms',
    time: 'since 13:40',
    status: failing,
  },
  {
    id: 'channel-failing',
    icon: 'broadcast',
    title: 'Slack #api-alerts isn’t receiving alerts',
    subtitle: 'acme · Channels',
    time: 'since 09:12',
    status: failing,
  },
];

const log: { label: string; entries: Logged[] }[] = [
  {
    label: 'Today',
    entries: [
      {
        id: 'compose-failed',
        kind: 'schema',
        attention: true,
        unseen: true,
        icon: 'x-circle',
        title: 'users subgraph didn’t compose on staging',
        subtitle: 'storefront-api · Kai',
        time: '14:10',
        status: failing,
      },
      {
        id: 'check-breaking',
        kind: 'schema',
        unseen: true,
        icon: 'warning',
        title: 'Schema check found 2 breaking changes',
        subtitle: 'storefront-api / production · Mira',
        time: '13:55',
      },
      {
        id: 'published',
        kind: 'schema',
        icon: 'upload-simple',
        title: '4 versions published to staging',
        subtitle: 'storefront-api · Kai, Mira',
        time: '12:48',
      },
      {
        id: 'proposal-approved',
        kind: 'schema',
        icon: 'check-circle',
        title: 'Proposal approved: Product.reviews',
        subtitle: 'storefront-api / production · Lena',
        time: '10:15',
      },
    ],
  },
  {
    label: 'Yesterday',
    entries: [
      {
        id: 'alert-recovered',
        kind: 'schema',
        icon: 'check-circle',
        title: 'p95 latency alert recovered',
        subtitle: 'storefront-api / production',
        time: '17:02',
      },
      {
        id: 'member-joined',
        kind: 'org',
        icon: 'users',
        title: 'Kai joined acme',
        subtitle: 'Invited by Lena',
        time: '16:20',
      },
    ],
  },
];

/** How many things need attention: what is going on right now, and the failed composition. */
export const attentionCount =
  rightNow.length + log.flatMap(group => group.entries).filter(entry => entry.attention).length;

/** The panel's content for a filter. `seen` drops the unseen marks, after Mark all as seen. */
export function activityFor(
  filter: ActivityFilter,
  seen: boolean,
): { now: ActivityEntry[]; groups: ActivityGroup[] } {
  const keep = (entry: Logged) =>
    filter === 'all' ||
    (filter === 'needs attention' ? entry.attention === true : entry.kind === filter);

  return {
    now:
      filter === 'all' || filter === 'needs attention'
        ? rightNow.map(entry => ({ ...entry, href: hrefOf(entry.id) }))
        : [],
    groups: log.map(group => ({
      label: group.label,
      entries: group.entries.filter(keep).map(({ kind: _, attention: __, ...entry }) => ({
        ...entry,
        href: hrefOf(entry.id),
        unseen: seen ? false : entry.unseen,
      })),
    })),
  };
}

const production = { project: 'storefront-api', target: 'production' };
const staging = { project: 'storefront-api', target: 'staging' };

/** The page opening an entry goes to, by the entry's id. */
export const destinations: Record<string, PinnedPage> = {
  'alert-firing': { ...production, location: { section: 'Metric Alerts', page: 'History' } },
  'channel-failing': { location: { section: 'Notifications', page: 'Channels' } },
  'compose-failed': { ...staging, location: { section: 'Schema', page: 'History' } },
  'check-breaking': { ...production, location: { section: 'Checks', page: 'Checks' } },
  published: { ...staging, location: { section: 'Schema', page: 'History' } },
  'proposal-approved': { ...production, location: { section: 'Schema', page: 'Proposals' } },
  'alert-recovered': { ...production, location: { section: 'Metric Alerts', page: 'History' } },
  'member-joined': { location: { section: 'Membership', page: 'Members' } },
};

/** An entry's address, as the app's router would give it. */
function hrefOf(id: string): string | undefined {
  const to = destinations[id];
  return (
    to &&
    `#/${['acme', to.project, to.target, to.location.page ?? to.location.section].filter(Boolean).join('/')}`
  );
}
