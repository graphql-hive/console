import { useState } from 'react';
import { graphql } from '../__generated__';
import type {
  DashboardBlockInput,
  DashboardClientsQuery,
  DashboardPreviousWeekQuery,
  OrganizationDashboardQuery,
} from '../__generated__/graphql';
import type { InvitationEntry } from '../../components/blocks/members/members';
import type { StatGroupEntry } from '../../components/blocks/stat-group/stat-group';
import type { BarEntry } from '../../components/data/bars/bars';
import { catalogueBlock } from '../block-picker';
import { formatCompact } from '../charts';
import { defaultDashboard, type DashboardPlacement } from '../dashboard';
import { nectar } from '../nectar';
import { dateOf } from './format';

/** The viewer's dashboard of an organization, with what its organization-wide blocks show. */
export const OrganizationDashboardDocument = graphql(`
  query OrganizationDashboard($organizationSlug: String!, $week: DateRangeInput!) {
    organizationBySlug(organizationSlug: $organizationSlug) {
      id
      slug
      viewerDashboard {
        isDefault
        blocks {
          id
          kind
          size
          style
          settings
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
      usageSummary(period: $week) {
        totalRequests
        totalFailures
        totalOperations
        duration {
          p95
        }
      }
      projects {
        edges {
          node {
            id
          }
        }
      }
      members(first: 500) {
        total
        edges {
          node {
            id
            isOwner
            role {
              id
              name
            }
          }
        }
      }
      invitations(first: 50) {
        total
        edges {
          node {
            id
            email
            expiresAt
            role {
              id
              name
            }
          }
        }
      }
    }
  }
`);

/** The week before, to say how this one moved. An organization that keeps one week has none. */
export const DashboardPreviousWeekDocument = graphql(`
  query DashboardPreviousWeek($organizationSlug: String!, $before: DateRangeInput!) {
    organizationBySlug(organizationSlug: $organizationSlug) {
      id
      usageSummary(period: $before) {
        totalRequests
        totalFailures
        duration {
          p95
        }
      }
    }
  }
`);

/** Who sent a target's requests over a period, for the Clients block. */
export const DashboardClientsDocument = graphql(`
  query DashboardClients($target: TargetReferenceInput!, $period: DateRangeInput!) {
    target(reference: $target) {
      id
      operationsStats(period: $period) {
        totalRequests
        clients {
          edges {
            node {
              name
              count
            }
          }
        }
      }
    }
  }
`);

export const UpdateViewerDashboardDocument = graphql(`
  mutation UpdateViewerDashboard($input: UpdateViewerDashboardInput!) {
    updateViewerDashboard(input: $input) {
      ok {
        dashboard {
          isDefault
        }
      }
      error {
        message
      }
    }
  }
`);

export const ResetViewerDashboardDocument = graphql(`
  mutation ResetViewerDashboard($input: ResetViewerDashboardInput!) {
    resetViewerDashboard(input: $input) {
      ok {
        dashboard {
          isDefault
        }
      }
      error {
        message
      }
    }
  }
`);

type Organization = NonNullable<OrganizationDashboardQuery['organizationBySlug']>;
type Block = Organization['viewerDashboard']['blocks'][number];

const sizes = { S: 's', M: 'm', L: 'l', FULL: 'full' } as const;
const styles = { OPEN: 'open', PANEL: 'panel', TRAY: 'tray' } as const;
const upper = <Key extends string>(names: Record<Key, string>, value: string) =>
  (Object.keys(names) as Key[]).find(key => names[key] === value)!;

/** A block as the dashboard places it, with what the catalogue says its kind may become. */
function placementOf(block: Block): DashboardPlacement & { target?: Block['target'] } {
  const drawn = defaultDashboard.find(one => one.id === block.kind);
  const listed = catalogueBlock(block.kind);
  const scoped = listed?.group.scoped ?? false;
  const settings = block.settings as { name?: string } | null;
  return {
    id: block.id,
    kind: block.kind,
    name: settings?.name ?? drawn?.name ?? listed?.block.title ?? block.kind,
    size: sizes[block.size],
    variant: styles[block.style],
    sizes: drawn?.sizes ?? listed?.block.sizes ?? ['s', 'm', 'l', 'full'],
    system: drawn?.system ?? listed?.block.system,
    filter: drawn?.filter ?? scoped,
    insights: drawn?.insights ?? scoped,
    target: block.target,
  };
}

/**
 * The viewer's layout from nectar, held the way the screen held its own: every change is sent as
 * the whole layout, and the layouts replaced while editing are kept so the last can be taken back.
 */
export function useDashboardLayout(organization: string, data: Organization | undefined) {
  const [changes, setChanges] = useState<DashboardPlacement[][]>([]);
  const blocks = data?.viewerDashboard.blocks ?? [];
  const layout = blocks.map(placementOf);
  const reference = { bySelector: { organizationSlug: organization } };
  const send = (next: readonly DashboardPlacement[]) => {
    const input = next.map((block): DashboardBlockInput => {
      const held = blocks.find(one => one.id === block.id);
      const kind = block.kind ?? block.id;
      const named =
        block.name !== placementOf({ ...(held ?? blocks[0]!), kind, settings: null }).name;
      return {
        id: block.id,
        kind,
        size: upper(sizes, block.size),
        style: upper(styles, block.variant),
        projectId: held?.project?.id,
        targetId: held?.target?.id,
        settings: named ? { name: block.name } : undefined,
      };
    });
    nectar.mutate(UpdateViewerDashboardDocument, {
      input: { organization: reference, blocks: input },
    });
  };
  return {
    layout,
    setLayout: (next: readonly DashboardPlacement[]) => {
      setChanges([...changes, layout]);
      send(next);
    },
    /** Without remembering it, as a change made outside Edit layout is. */
    replace: send,
    reset: () => {
      setChanges([...changes, layout]);
      nectar.mutate(ResetViewerDashboardDocument, { input: { organization: reference } });
    },
    canUndo: changes.length > 0,
    undo: () => {
      const last = changes.at(-1);
      if (last) {
        send(last);
        setChanges(changes.slice(0, -1));
      }
    },
    forget: () => setChanges([]),
  };
}

const words = ['No', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine'];
const counted = (count: number) => words[count] ?? String(count);

/** The page's lede: how many of the organization's projects have something that needs someone. */
export function dashboardLede(data: Organization | undefined, needing: number): string | undefined {
  if (!data) {
    return undefined;
  }
  const quiet = data.projects.edges.length - needing;
  if (data.projects.edges.length === 0) {
    return 'No projects yet. Create one to start publishing schemas.';
  }
  if (needing === 0) {
    return 'Nothing needs you. Every project is quiet.';
  }
  const need = `${counted(needing)} ${needing === 1 ? 'project needs' : 'projects need'} you.`;
  return quiet <= 0
    ? need
    : `${need} The other ${counted(quiet).toLowerCase()} ${quiet === 1 ? 'is' : 'are'} quiet.`;
}

const percent = (share: number, digits: number) => `${(share * 100).toFixed(digits)}%`;
const latency = (ms: number) => (ms >= 1000 ? `${(ms / 1000).toFixed(2)}s` : `${Math.round(ms)}ms`);
const success = (summary: { totalRequests: number; totalFailures: number }) =>
  summary.totalRequests > 0 ? 1 - summary.totalFailures / summary.totalRequests : 1;

/** "11 – 17 Nov": the days a period covers. */
export const periodLabel = (period: { from: string; to: string }) =>
  `${dateOf(period.from)} – ${dateOf(period.to)}`;

/** The This week block: the organization's traffic, and how it moved since the week before. */
export function toWeekStats(
  data: Organization | undefined,
  before: DashboardPreviousWeekQuery | undefined,
): StatGroupEntry[] {
  const week = data?.usageSummary;
  if (!week) {
    return [];
  }
  const previous = before?.organizationBySlug?.usageSummary;
  const compared = previous && previous.totalRequests > 0 ? previous : undefined;
  const moved = compared && week.totalRequests / compared.totalRequests - 1;
  const points = compared && (success(week) - success(compared)) * 100;
  const slower = compared && week.duration.p95 - compared.duration.p95;
  return [
    {
      label: 'Requests',
      value: formatCompact(week.totalRequests),
      change:
        moved === undefined ? undefined : `${moved < 0 ? '↓' : '↑'} ${percent(Math.abs(moved), 1)}`,
      tone: moved === undefined ? undefined : moved < 0 ? 'danger' : 'success',
      caption: 'total served',
    },
    {
      label: 'Operations',
      value: String(week.totalOperations),
      caption: 'distinct, by hash',
    },
    {
      label: 'Success rate',
      value: percent(success(week), 2),
      change:
        points === undefined
          ? undefined
          : `${points < 0 ? '↓' : '↑'} ${Math.abs(points).toFixed(2)} pts`,
      tone: points === undefined ? undefined : points < 0 ? 'danger' : 'success',
      caption: 'no GraphQL errors',
    },
    {
      label: 'p95 latency',
      value: latency(week.duration.p95),
      change:
        slower === undefined
          ? undefined
          : `${slower > 0 ? '↑' : '↓'} ${Math.abs(Math.round(slower))}ms`,
      tone: slower === undefined ? undefined : slower > 0 ? 'danger' : 'success',
      caption: '19 in 20 are faster',
    },
  ];
}

const day = 24 * 3_600_000;
const plural = (count: number, one: string) => `${count} ${one}${count === 1 ? '' : 's'}`;
const resend = { label: 'Resend', onClick: () => undefined };

/** The Members block: how many, what they may do in a sentence, and who is still invited. */
export function toMembers(data: Organization | undefined, now: Date, shown = 2) {
  const members = data?.members.edges.map(edge => edge.node) ?? [];
  const named = (name: string) => members.filter(member => member.role.name === name).length;
  const admins = named('Admin');
  const viewers = named('Viewer');
  const custom = members.length - admins - viewers;
  const roles = [
    admins > 0 && plural(admins, 'admin'),
    viewers > 0 && plural(viewers, 'viewer'),
    custom > 0 && `${custom} in custom roles`,
  ].filter(Boolean);
  const invited = data?.invitations?.edges.map(edge => edge.node) ?? [];
  const invitations = invited.slice(0, shown).map((invitation): InvitationEntry => {
    const left = Math.ceil((new Date(invitation.expiresAt).getTime() - now.getTime()) / day);
    return {
      email: invitation.email,
      role: invitation.role.name,
      status:
        left > 1
          ? `expires in ${left} days`
          : left === 1
            ? 'expires tomorrow'
            : left === 0
              ? 'expires today'
              : `expired ${plural(-left, 'day')} ago`,
      tone: left < 0 ? 'warning' : undefined,
      action: resend,
    };
  });
  return {
    count: String(data?.members.total ?? members.length),
    roles: roles.length > 0 ? `${roles.join(', ')}.` : undefined,
    invitations,
    waiting: invited.length,
    more: invited.length > shown ? `+ ${invited.length - shown} more in Members` : undefined,
  };
}

/** The Clients block: the four clients that send the most, and the rest as one bar. */
export function toClientShares(data: DashboardClientsQuery | undefined, shown = 4) {
  const stats = data?.target?.operationsStats;
  const clients = [...(stats?.clients.edges.map(edge => edge.node) ?? [])].sort(
    (a, b) => b.count - a.count,
  );
  const total = clients.reduce((sum, client) => sum + client.count, 0);
  const bar = (label: string, count: number, muted?: boolean): BarEntry => ({
    label,
    value: percent(total > 0 ? count / total : 0, 0),
    share: total > 0 ? count / total : 0,
    muted,
  });
  const rest = clients.slice(shown);
  return {
    total: clients.length,
    items: [
      ...clients.slice(0, shown).map(client => bar(client.name, client.count)),
      ...(rest.length > 0
        ? [
            bar(
              plural(rest.length, 'other'),
              rest.reduce((sum, client) => sum + client.count, 0),
              true,
            ),
          ]
        : []),
    ],
  };
}
