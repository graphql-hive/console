import { graphql } from '../__generated__';
import type { ShellActivityQuery } from '../__generated__/graphql';
import type { ActionEntry } from '../../components/blocks/action-list/action-list';
import type {
  ActivityEntry,
  ActivityFilter,
  ActivityGroup,
} from '../../components/navigation/activity-panel/activity-panel';
import type { PinnedPage } from '../pins';
import { dateOf, dayLabel, momentOf, timeAgo, timeOf } from './format';

/** What is wrong right now and what happened lately in an organization, for the bell and the dashboard. */
export const ShellActivityDocument = graphql(`
  query ShellActivity($organizationSlug: String!) {
    organizationBySlug(organizationSlug: $organizationSlug) {
      id
      slug
      viewerUnseenActivityCount
      attention {
        id
        type
        severity
        at
        subject
        count
        project {
          id
          slug
        }
        target {
          id
          slug
        }
      }
      activity(first: 40) {
        edges {
          node {
            id
            type
            kind
            at
            count
            subject
            needsAttention
            seen
            actors {
              name
            }
            project {
              id
              slug
            }
            target {
              id
              slug
            }
          }
        }
      }
    }
  }
`);

export const MarkActivitySeenDocument = graphql(`
  mutation MarkActivitySeen($input: MarkActivitySeenInput!) {
    markActivitySeen(input: $input) {
      ok {
        organization {
          id
          viewerUnseenActivityCount
        }
      }
      error {
        message
      }
    }
  }
`);

type Organization = NonNullable<ShellActivityQuery['organizationBySlug']>;
type Attention = Organization['attention'][number];
type Entry = Organization['activity']['edges'][number]['node'];
type Place = { project?: { slug: string } | null; target?: { slug: string } | null };

const placeOf = ({ project, target }: Place) =>
  [project?.slug, target?.slug].filter(Boolean).join(' / ');
const at = ({ project, target }: Place) => ({ project: project?.slug, target: target?.slug });
const plural = (count: number, one: string) => `${count} ${one}${count === 1 ? '' : 's'}`;

const hrefOf = (organization: string, to: PinnedPage) =>
  `#/${[organization, to.project, to.target, to.location.page ?? to.location.section]
    .filter(Boolean)
    .join('/')}`;

type Told = Pick<ActivityEntry, 'icon' | 'title'> & { to: PinnedPage };

// What each thing that needs someone says, and the page that deals with it.
function attentionOf(item: Attention): Told & { dashboardTitle: string } {
  const subject = item.subject ?? '';
  const here = at(item);
  switch (item.type) {
    case 'ALERT_FIRING':
      return {
        icon: 'bell-ringing',
        title: `${subject} alert is firing`,
        dashboardTitle: `Alert firing · ${subject}`,
        to: { ...here, location: { section: 'Metric Alerts', page: 'History' } },
      };
    case 'SCHEMA_CHECK_FAILING':
      return {
        icon: 'x-circle',
        title: 'Schema check failing',
        dashboardTitle: 'Schema check failing',
        to: { ...here, location: { section: 'Checks', page: 'Checks' } },
      };
    case 'SCHEMA_NOT_COMPOSING':
      return {
        icon: 'x-circle',
        title: subject ? `${subject} subgraph doesn’t compose` : 'Schema doesn’t compose',
        dashboardTitle: 'Schema doesn’t compose',
        to: { ...here, location: { section: 'Schema', page: 'History' } },
      };
    case 'CHANNEL_FAILING':
      return {
        icon: 'broadcast',
        title: `${subject} isn’t receiving alerts`,
        dashboardTitle: `Channel failing · ${subject}`,
        to: { location: { section: 'Notifications', page: 'Channels' } },
      };
    case 'USAGE_LIMIT_EXCEEDED':
      return {
        icon: 'warning',
        title: 'Monthly operations limit reached',
        dashboardTitle: 'Monthly operations limit reached',
        to: { location: { section: 'Subscription' } },
      };
    case 'USAGE_LIMIT_NEAR':
      return {
        icon: 'warning',
        title: 'Close to the monthly operations limit',
        dashboardTitle: 'Close to the monthly operations limit',
        to: { location: { section: 'Subscription' } },
      };
    case 'ACCESS_TOKEN_EXPIRING':
      return {
        icon: 'warning',
        title: `${subject} token expires ${dateOf(item.at)}`,
        dashboardTitle: `${subject} token`,
        to: { ...here, location: { section: 'Access Tokens' } },
      };
    case 'MEMBERS_AWAITING_CONFIRMATION':
      return {
        icon: 'users',
        title: `${plural(item.count, 'member')} waiting to be confirmed`,
        dashboardTitle: `${plural(item.count, 'member')} waiting to be confirmed`,
        to: { location: { section: 'Membership', page: 'Members' } },
      };
  }
}

// What each entry of the log says, and the page it is about.
function entryOf(entry: Entry, organization: string): Told {
  const subject = entry.subject ?? '';
  const here = at(entry);
  const target = entry.target?.slug ?? '';
  const history = { ...here, location: { section: 'Schema', page: 'History' } };
  const checks = { ...here, location: { section: 'Checks', page: 'Checks' } };
  const proposals = { ...here, location: { section: 'Schema', page: 'Proposals' } };
  const alerts = { ...here, location: { section: 'Metric Alerts', page: 'History' } };
  const members = { location: { section: 'Membership', page: 'Members' } };
  const projects = { location: { section: 'Projects' } };
  switch (entry.type) {
    case 'SCHEMA_PUBLISHED':
      return {
        icon: 'upload-simple',
        title:
          entry.count > 1
            ? `${entry.count} versions published to ${target}`
            : `${subject ? `${subject} subgraph` : 'Schema'} published to ${target}`,
        to: history,
      };
    case 'SCHEMA_COMPOSITION_FAILED':
      return {
        icon: 'x-circle',
        title: `${subject ? `${subject} subgraph` : 'Schema'} didn’t compose on ${target}`,
        to: history,
      };
    case 'SCHEMA_CHECK_FAILED':
      return {
        icon: 'warning',
        title:
          entry.count > 0
            ? `Schema check found ${plural(entry.count, 'breaking change')}`
            : 'Schema check failed',
        to: checks,
      };
    case 'SCHEMA_CHECK_APPROVED':
      return { icon: 'check-circle', title: 'Failed schema check approved', to: checks };
    case 'PROPOSAL_OPENED':
      return { icon: 'tree-structure', title: `Proposal opened: ${subject}`, to: proposals };
    case 'PROPOSAL_APPROVED':
      return { icon: 'check-circle', title: `Proposal approved: ${subject}`, to: proposals };
    case 'PROPOSAL_IMPLEMENTED':
      return { icon: 'check-circle', title: `Proposal implemented: ${subject}`, to: proposals };
    case 'PROPOSAL_CLOSED':
      return { icon: 'x-circle', title: `Proposal closed: ${subject}`, to: proposals };
    case 'ALERT_FIRING':
      return { icon: 'bell', title: `${subject} alert fired`, to: alerts };
    case 'ALERT_RECOVERED':
      return { icon: 'check-circle', title: `${subject} alert recovered`, to: alerts };
    case 'MEMBER_INVITED':
      return {
        icon: 'users',
        title: `${subject} was invited`,
        to: { location: { section: 'Membership', page: 'Invitations' } },
      };
    case 'MEMBER_JOINED':
      return { icon: 'users', title: `${subject} joined ${organization}`, to: members };
    case 'MEMBER_REMOVED':
      return { icon: 'users', title: `${subject} was removed`, to: members };
    case 'PROJECT_CREATED':
      return {
        icon: 'cube',
        title: `Project ${entry.project?.slug ?? subject} created`,
        to: projects,
      };
    case 'PROJECT_DELETED':
      return { icon: 'cube', title: `Project ${subject} deleted`, to: projects };
    case 'TARGET_CREATED':
      return {
        icon: 'target',
        title: `Target ${entry.target?.slug ?? subject} created`,
        to: { project: here.project, location: { section: 'Overview' } },
      };
    case 'TARGET_DELETED':
      return {
        icon: 'target',
        title: `Target ${subject} deleted`,
        to: { project: here.project, location: { section: 'Overview' } },
      };
    case 'PLAN_CHANGED':
      return {
        icon: 'credit-card',
        title: `Plan changed to ${subject}`,
        to: { location: { section: 'Subscription' } },
      };
  }
}

const failing = { tone: 'danger', label: 'Failing' } as const;

const shows = (entry: Entry, filter: ActivityFilter) =>
  filter === 'all' ||
  (filter === 'needs attention'
    ? entry.needsAttention
    : filter === 'org'
      ? entry.kind === 'ORGANIZATION'
      : entry.kind !== 'ORGANIZATION');

// The log by day, newest first, noting where each entry goes.
function groupsOf(
  organization: string,
  entries: readonly Entry[],
  now: Date,
  destinations: Record<string, PinnedPage> = {},
): ActivityGroup[] {
  const groups: ActivityGroup[] = [];
  for (const entry of entries) {
    const { to, ...told } = entryOf(entry, organization);
    destinations[entry.id] = to;
    const label = dayLabel(entry.at, now);
    const group = groups.at(-1)?.label === label ? groups.at(-1)! : { label, entries: [] };
    if (group !== groups.at(-1)) {
      groups.push(group);
    }
    const who = entry.actors.map(actor => actor.name).join(', ');
    (group.entries as ActivityEntry[]).push({
      ...told,
      id: entry.id,
      subtitle: [placeOf(entry), who].filter(Boolean).join(' · ') || undefined,
      time: timeOf(entry.at),
      status: entry.needsAttention ? failing : undefined,
      unseen: !entry.seen,
      href: hrefOf(organization, to),
    });
  }
  return groups;
}

export type ShellActivity = {
  /** How many things need attention: what is wrong right now, and what went wrong and still is. */
  attention: number;
  unseen: boolean;
  now: ActivityEntry[];
  groups: ActivityGroup[];
  /** The page opening an entry goes to, by the entry's id. */
  destinations: Record<string, PinnedPage>;
};

/** The Activity panel's content for a filter: what is still true, then the log by day. */
export function toShellActivity(
  data: ShellActivityQuery | undefined,
  filter: ActivityFilter,
  now: Date,
): ShellActivity {
  const organization = data?.organizationBySlug;
  if (!organization) {
    return { attention: 0, unseen: false, now: [], groups: [], destinations: {} };
  }
  const destinations: Record<string, PinnedPage> = {};
  const entries = organization.activity.edges.map(edge => edge.node);
  const rightNow = organization.attention.map((item): ActivityEntry => {
    const { to, dashboardTitle: _, ...told } = attentionOf(item);
    destinations[item.id] = to;
    return {
      ...told,
      id: item.id,
      subtitle: placeOf(item) || organization.slug,
      time: item.type === 'ACCESS_TOKEN_EXPIRING' ? '' : `since ${momentOf(item.at, now)}`,
      status: item.severity === 'DANGER' ? failing : undefined,
      href: hrefOf(organization.slug, to),
    };
  });
  const groups = groupsOf(
    organization.slug,
    entries.filter(one => shows(one, filter)),
    now,
    destinations,
  );
  return {
    attention: rightNow.length + entries.filter(entry => entry.needsAttention).length,
    unseen: organization.viewerUnseenActivityCount > 0,
    now: filter === 'all' || filter === 'needs attention' ? rightNow.slice(0, 3) : [],
    groups,
    destinations,
  };
}

/** What needs the person, as the dashboard's Needs attention block lists it. */
export function toAttentionRows(data: ShellActivityQuery | undefined, now: Date): ActionEntry[] {
  const organization = data?.organizationBySlug;
  return (organization?.attention ?? []).map(item => {
    const told = attentionOf(item);
    return {
      tone:
        item.severity === 'DANGER' ? 'danger' : item.severity === 'WARNING' ? 'warning' : 'default',
      icon: told.icon,
      title: told.dashboardTitle,
      subtitle: placeOf(item) || organization?.slug,
      type:
        item.type === 'ACCESS_TOKEN_EXPIRING'
          ? `expires ${dateOf(item.at)}`
          : timeAgo(item.at, now),
      href: hrefOf(organization?.slug ?? '', told.to),
    };
  });
}

const pageKinds = { SCHEMA: 'schema', ALERTS: 'alerts', ORGANIZATION: 'org' } as const;

const attentionKind = (type: Attention['type']) =>
  type === 'ALERT_FIRING' || type === 'CHANNEL_FAILING'
    ? 'alerts'
    : type.startsWith('SCHEMA')
      ? 'schema'
      : 'org';

/**
 * The Activity page's content for a filter: what needs someone, then the log by day. One kind
 * keeps only what needs attention of that kind. `needing` counts everything that needs someone.
 */
export function toActivityPage(
  data: ShellActivityQuery | undefined,
  filter: 'all' | 'needs attention' | 'schema' | 'alerts' | 'org',
  now: Date,
): { attention: ActionEntry[]; groups: ActivityGroup[]; needing: number } {
  const organization = data?.organizationBySlug;
  if (!organization) {
    return { attention: [], groups: [], needing: 0 };
  }
  const kind = filter === 'all' || filter === 'needs attention' ? undefined : filter;
  const rows = toAttentionRows(data, now);
  const entries = organization.activity.edges
    .map(edge => edge.node)
    .filter(entry => !kind || pageKinds[entry.kind] === kind);
  return {
    attention: rows.filter(
      (_, index) => !kind || attentionKind(organization.attention[index]!.type) === kind,
    ),
    groups: filter === 'needs attention' ? [] : groupsOf(organization.slug, entries, now),
    needing: rows.length,
  };
}
