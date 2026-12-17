import { graphql } from '../__generated__';
import type { ShellActivityQuery } from '../__generated__/graphql';
import type { ActionEntry } from '../../components/blocks/action-list/action-list';
import type {
  ActivityEntry,
  ActivityFilter,
  ActivityGroup,
} from '../../components/navigation/activity-panel/activity-panel';
import { activityWords as words } from '../activity';
import { addressOf } from '../address';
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
        entityId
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
            entityId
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

/** Where an entry goes: a page, and the one thing on it the entry is about. */
export type Destination = PinnedPage & { entity?: string };

const hrefOf = (organization: string, to: Destination) => addressOf({ organization, ...to });

type Told = Pick<ActivityEntry, 'icon' | 'title'> & { to: Destination };

// What each thing that needs someone says, and the page that deals with it.
function attentionOf(item: Attention): Told & { dashboardTitle: string } {
  const subject = item.subject ?? '';
  const here = at(item);
  const entity = item.entityId ?? undefined;
  switch (item.type) {
    case 'ALERT_FIRING':
      return {
        icon: 'bell-ringing',
        title: words.attention.alertFiring(subject),
        dashboardTitle: words.attention.alertFiringShort(subject),
        to: { ...here, location: { section: 'Metric Alerts', page: 'History' }, entity },
      };
    case 'SCHEMA_CHECK_FAILING':
      return {
        icon: 'x-circle',
        title: words.attention.checkFailing,
        dashboardTitle: words.attention.checkFailing,
        to: { ...here, location: { section: 'Checks', page: 'Checks' }, entity },
      };
    case 'SCHEMA_NOT_COMPOSING':
      return {
        icon: 'x-circle',
        title: words.attention.notComposing(subject),
        dashboardTitle: words.attention.notComposingShort,
        to: { ...here, location: { section: 'Schema', page: 'History' }, entity },
      };
    case 'CHANNEL_FAILING':
      return {
        icon: 'broadcast',
        title: words.attention.channelFailing(subject),
        dashboardTitle: words.attention.channelFailingShort(subject),
        to: { location: { section: 'Notifications', page: 'Channels' }, entity },
      };
    case 'USAGE_LIMIT_EXCEEDED':
      return {
        icon: 'warning',
        title: words.attention.limitReached,
        dashboardTitle: words.attention.limitReached,
        to: { location: { section: 'Subscription' } },
      };
    case 'USAGE_LIMIT_NEAR':
      return {
        icon: 'warning',
        title: words.attention.limitNear,
        dashboardTitle: words.attention.limitNear,
        to: { location: { section: 'Subscription' } },
      };
    case 'ACCESS_TOKEN_EXPIRING':
      return {
        icon: 'warning',
        title: words.attention.tokenExpiring(subject, dateOf(item.at)),
        dashboardTitle: words.attention.tokenExpiringShort(subject),
        to: { ...here, location: { section: 'Access Tokens' } },
      };
    case 'MEMBERS_AWAITING_CONFIRMATION':
      return {
        icon: 'users',
        title: words.attention.awaitingConfirmation(item.count),
        dashboardTitle: words.attention.awaitingConfirmation(item.count),
        to: { location: { section: 'Membership', page: 'Members' } },
      };
  }
}

// What each entry of the log says, and the page it is about.
function entryOf(entry: Entry, organization: string): Told {
  const subject = entry.subject ?? '';
  const here = at(entry);
  const target = entry.target?.slug ?? '';
  const entity = entry.entityId ?? undefined;
  const history = { ...here, location: { section: 'Schema', page: 'History' }, entity };
  const checks = { ...here, location: { section: 'Checks', page: 'Checks' }, entity };
  const proposals = { ...here, location: { section: 'Schema', page: 'Proposals' }, entity };
  const alerts = { ...here, location: { section: 'Metric Alerts', page: 'History' }, entity };
  const members = { location: { section: 'Membership', page: 'Members' } };
  const projects = { location: { section: 'Projects' } };
  switch (entry.type) {
    case 'SCHEMA_PUBLISHED':
      return {
        icon: 'upload-simple',
        title: words.entries.published(subject, target, entry.count),
        to: history,
      };
    case 'SCHEMA_COMPOSITION_FAILED':
      return {
        icon: 'x-circle',
        title: words.entries.didntCompose(subject, target),
        to: history,
      };
    case 'SCHEMA_CHECK_FAILED':
      return {
        icon: 'warning',
        title: words.entries.checkFailed(entry.count),
        to: checks,
      };
    case 'SCHEMA_CHECK_APPROVED':
      return { icon: 'check-circle', title: words.entries.checkApproved, to: checks };
    case 'PROPOSAL_OPENED':
      return {
        icon: 'tree-structure',
        title: words.entries.proposalOpened(subject),
        to: proposals,
      };
    case 'PROPOSAL_APPROVED':
      return {
        icon: 'check-circle',
        title: words.entries.proposalApproved(subject),
        to: proposals,
      };
    case 'PROPOSAL_IMPLEMENTED':
      return {
        icon: 'check-circle',
        title: words.entries.proposalImplemented(subject),
        to: proposals,
      };
    case 'PROPOSAL_CLOSED':
      return { icon: 'x-circle', title: words.entries.proposalClosed(subject), to: proposals };
    case 'ALERT_FIRING':
      return { icon: 'bell', title: words.entries.alertFired(subject), to: alerts };
    case 'ALERT_RECOVERED':
      return { icon: 'check-circle', title: words.entries.alertRecovered(subject), to: alerts };
    case 'MEMBER_INVITED':
      return {
        icon: 'users',
        title: words.entries.invited(subject),
        to: { location: { section: 'Membership', page: 'Invitations' } },
      };
    case 'MEMBER_JOINED':
      return { icon: 'users', title: words.entries.joined(subject, organization), to: members };
    case 'MEMBER_REMOVED':
      return { icon: 'users', title: words.entries.removed(subject), to: members };
    case 'PROJECT_CREATED':
      return {
        icon: 'cube',
        title: words.entries.projectCreated(entry.project?.slug ?? subject),
        to: projects,
      };
    case 'PROJECT_DELETED':
      return { icon: 'cube', title: words.entries.projectDeleted(subject), to: projects };
    case 'TARGET_CREATED':
      return {
        icon: 'target',
        title: words.entries.targetCreated(entry.target?.slug ?? subject),
        to: { project: here.project, location: { section: 'Overview' } },
      };
    case 'TARGET_DELETED':
      return {
        icon: 'target',
        title: words.entries.targetDeleted(subject),
        to: { project: here.project, location: { section: 'Overview' } },
      };
    case 'PLAN_CHANGED':
      return {
        icon: 'credit-card',
        title: words.entries.planChanged(subject),
        to: { location: { section: 'Subscription' } },
      };
  }
}

const failing = { tone: 'danger', label: words.failing } as const;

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
  destinations: Record<string, Destination> = {},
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
  destinations: Record<string, Destination>;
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
  const destinations: Record<string, Destination> = {};
  const entries = organization.activity.edges.map(edge => edge.node);
  const rightNow = organization.attention.map((item): ActivityEntry => {
    const { to, dashboardTitle: _, ...told } = attentionOf(item);
    destinations[item.id] = to;
    return {
      ...told,
      id: item.id,
      subtitle: placeOf(item) || organization.slug,
      time:
        item.type === 'ACCESS_TOKEN_EXPIRING' ? '' : words.attention.since(momentOf(item.at, now)),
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
          ? words.attention.expires(dateOf(item.at))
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
