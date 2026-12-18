import type { Resolvers } from '../__generated__/types';
import { can, noAccess } from '../answer/can';
import { statusOf } from '../world/apps';
import { historyOf } from '../world/history';
import {
  endTransfer,
  invitationDays,
  invitationsOf,
  transferDays,
  transferOf,
} from '../world/membership';
import { hiddenId, preferencesOf } from '../world/preferences';
import { contractsOf } from '../world/settings';
import { slugOf } from '../world/slugs';
import { provisionOf } from '../world/sso';
import { ago } from '../world/time';
import { boundOf, bucketCount, overTime, type Atom, type Traffic } from '../world/traffic';
import type { OrganizationNode, RoleNode, World } from '../world/world';
import { verdictOf } from './apps';
import { canBeApproved } from './schema-history';

// Answers for the small things the redesign draws and the API lacks, one feature after another.

const day = 86_400_000;

const refused = (message: string) => ({ ok: null, error: { message } });

const pendingTransfer = (world: World, organization: OrganizationNode, now: Date) => {
  const members = world.membersOf(organization);
  const transfer = transferOf(organization, members);
  const owner = members.find(member => member.data.owner);
  if (!transfer || owner?.person !== world.viewer) {
    return null;
  }
  const requestedAt = new Date(ago(now, transfer.asked)).getTime();
  const expiresAt = requestedAt + transferDays * day;
  return expiresAt > now.getTime()
    ? {
        recipient: transfer.to,
        requestedAt: new Date(requestedAt).toISOString(),
        expiresAt: new Date(expiresAt).toISOString(),
      }
    : null;
};

// Buckets are held by the whole hour, so they are scaled to the requests the span really had,
// and rounded so the bands still add up to that number.
const bands = (
  traffic: Traffic,
  pick: (atom: Atom) => boolean,
  from: number,
  to: number,
): number[] => {
  const buckets = Array.from(traffic.buckets(pick, from, to));
  const held = buckets.reduce((sum, one) => sum + one, 0);
  const requests = Math.round(traffic.requests(pick, from, to));
  if (held === 0 || requests === 0) {
    return buckets.map(() => 0);
  }
  const exact = buckets.map(count => (count / held) * requests);
  const counts = exact.map(Math.floor);
  let left = requests - counts.reduce((sum, one) => sum + one, 0);
  const order = exact
    .map((value, index) => ({ index, rest: value - Math.floor(value) }))
    .sort((a, b) => b.rest - a.rest);
  for (const { index } of order) {
    if (left-- <= 0) {
      break;
    }
    counts[index] = counts[index]! + 1;
  }
  return counts;
};

const total = (connection: { total?: number; edges?: readonly unknown[] | null }) =>
  connection.total ?? connection.edges?.length ?? 0;

const tagProblem = (include: readonly string[], exclude: readonly string[]) =>
  include.length === 0 && exclude.length === 0
    ? 'Provide at least one value for either included tags or excluded tags'
    : include.some(tag => exclude.includes(tag))
      ? 'Included and exclude tags must not intersect'
      : null;

type InvitationProblem = {
  code: 'NOT_FOUND' | 'EXPIRED' | 'WRONG_ACCOUNT' | 'ALREADY_MEMBER' | 'PROVISIONED_ACCOUNT';
  organizationName: string | null;
  expiredAt: string | null;
};

/** Why the viewer cannot accept the invitation a code names, or the invitation when they can. */
export function invitationFor(world: World, code: string, now: Date) {
  const invitation = world.everyOrganization
    .flatMap(organization => invitationsOf(organization))
    .find(one => one.code === code);
  const problem = (
    which: InvitationProblem['code'],
    rest: Partial<InvitationProblem> = {},
  ): { problem: InvitationProblem } => ({
    problem: { code: which, organizationName: null, expiredAt: null, ...rest },
  });
  if (!invitation) {
    return problem('NOT_FOUND');
  }
  if (invitation.data.email !== world.viewer.email) {
    return problem('WRONG_ACCOUNT');
  }
  const organizationName = slugOf(invitation.organization);
  const expiresAt = new Date(ago(now, invitation.data.sent)).getTime() + invitationDays * day;
  if (expiresAt <= now.getTime()) {
    return problem('EXPIRED', { organizationName, expiredAt: new Date(expiresAt).toISOString() });
  }
  if (world.membersOf(invitation.organization).some(member => member.person === world.viewer)) {
    return problem('ALREADY_MEMBER', { organizationName });
  }
  const provisioned = provisionOf(world.viewer);
  if (provisioned && !provisioned.pending) {
    return problem('PROVISIONED_ACCOUNT', { organizationName });
  }
  return { invitation, expiresAt: new Date(expiresAt).toISOString() };
}

export const extensionResolvers: Resolvers = {
  Query: {
    viewerPreferences: (_, _args, { world }) => preferencesOf(world, world.viewer),
  },
  Organization: {
    pendingOwnershipTransfer: (organization, _args, { world, now }) =>
      pendingTransfer(world, organization, now),
  },
  OperationsStats: {
    durationHistogram: ({ traffic, pick, from, to }) =>
      bands(traffic, pick, from, to).map((count, index) => ({
        from: index === 0 ? 0 : boundOf(index),
        to: index === bucketCount - 1 ? null : boundOf(index + 1),
        count,
      })),
    durationHeatmap: ({ traffic, pick, from, to }, { resolution }) => ({
      bands: Array.from({ length: bucketCount }, (_, index) => (index === 0 ? 0 : boundOf(index))),
      columns: overTime(from, to, resolution, (start, end) => bands(traffic, pick, start, end)).map(
        ({ date, value }) => ({ date, counts: value }),
      ),
    }),
  },
  SupportTicket: {
    requester: (ticket, _args, { world }) =>
      (ticket.data.by !== undefined && world.person(ticket.data.by)) || null,
  },
  SupportTicketComment: {
    author: (comment, _args, { world }) => {
      const by = (comment as { by?: string }).by;
      return (by !== undefined && world.person(by)) || null;
    },
  },
  MemberConnection: { totalCount: total },
  GroupConnection: { totalCount: total },
  OrganizationInvitationConnection: { totalCount: total },
  SupportTicketConnection: { totalCount: total },
  SchemaProposalConnection: { totalCount: total },
  Target: {
    createdAt: (target, _args, { now }) =>
      ago(now, target.data.created ?? target.project.data.created),
  },
  Project: {
    schemaChecksSummary: (project, { period }, { world, now }) => {
      const from = new Date(period.from).getTime();
      const to = new Date(period.to).getTime();
      const checks = world
        .targetsOf(project)
        .flatMap(target => historyOf(target).checks)
        .filter(check => {
          const at = new Date(ago(now, check.check.ago)).getTime();
          return at >= from && at <= to;
        });
      const failed = checks.filter(check => check.__typename === 'FailedSchemaCheck');
      return {
        total: checks.length,
        successful: checks.length - failed.length,
        failed: failed.length,
        awaitingApproval: failed.filter(canBeApproved).length,
      };
    },
  },
  ViewerPreferences: {
    // A banner hidden for a target or an organization that is gone has nothing left to hide.
    hiddenItems: (preferences, _args, { world }) =>
      preferences.hidden.filter(
        item =>
          world.everyOrganization.includes(item.organization) &&
          (!item.target || world.target({ id: item.target.id }) === item.target),
      ),
  },
  HiddenItem: {
    type: item => (item.banner === undefined ? 'GETTING_STARTED' : 'BANNER'),
    banner: item => item.banner ?? null,
    target: item => item.target ?? null,
    hiddenAt: (item, _args, { now }) => ago(now, item.ago),
  },
  OrganizationInvitationPayload: {
    email: payload => payload.email ?? '',
    role: payload => {
      if (!payload.role) {
        throw new Error('The invitation has no role.');
      }
      return payload.role as RoleNode;
    },
    expiresAt: payload => payload.expiresAt ?? '',
  },
  OrganizationInvitationError: {
    code: error => error.code ?? 'NOT_FOUND',
    organizationName: error => error.organizationName ?? null,
    expiredAt: error => error.expiredAt ?? null,
  },
  AppDeployment: {
    retirement: (app, _args, { now }) => (statusOf(app) === 'active' ? verdictOf(app, now) : null),
  },
  Mutation: {
    cancelOrganizationTransfer: (_, { input }, { world, now }) => {
      const reference = input.organization;
      const organization = world.organizations.find(one =>
        reference.byId != null
          ? one.id === reference.byId
          : one === world.organization({ slug: reference.bySelector?.organizationSlug ?? '' }),
      );
      if (!organization || !pendingTransfer(world, organization, now)) {
        return refused('There is no transfer to cancel.');
      }
      endTransfer(organization);
      return { ok: { organization }, error: null };
    },
    updateContract: (_, { input }, { world, now }) => {
      for (const organization of world.organizations) {
        for (const project of world.projectsOf(organization)) {
          for (const target of world.targetsOf(project)) {
            const updatedContract = contractsOf(target, now).find(
              one => one.id === input.contractId,
            );
            if (!updatedContract) {
              continue;
            }
            if (!can(world, target, 'target:modifySettings')) {
              throw noAccess('target:modifySettings');
            }
            const tags = tagProblem(input.includeTags ?? [], input.excludeTags ?? []);
            if (tags) {
              return {
                ok: null,
                error: {
                  message: 'Something went wrong.',
                  details: {
                    target: null,
                    contractName: null,
                    includeTags: tags,
                    excludeTags: tags,
                  },
                },
              };
            }
            updatedContract.includeTags = input.includeTags ? [...input.includeTags] : null;
            updatedContract.excludeTags = input.excludeTags ? [...input.excludeTags] : null;
            updatedContract.removeUnreachableTypesFromPublicApiSchema =
              input.removeUnreachableTypesFromPublicApiSchema;
            return { ok: { updatedContract }, error: null };
          }
        }
      }
      return { ok: null, error: { message: 'Contract not found.', details: null } };
    },
    updateViewerPreferences: (_, { input }, { world }) => {
      const preferences = preferencesOf(world, world.viewer);
      if (input.bellOnlyForAttention != null) {
        preferences.bellOnlyForAttention = input.bellOnlyForAttention;
      }
      if (input.activityKinds) {
        preferences.activityKinds = [...new Set(input.activityKinds)];
      }
      return { ok: { preferences }, error: null };
    },
    hideItem: (_, { input }, { world }) => {
      const preferences = preferencesOf(world, world.viewer);
      const organization = world.organizations.find(one => one.id === input.organizationId);
      const target = input.targetId == null ? undefined : world.target({ id: input.targetId });
      const banner = input.type === 'BANNER' ? (input.banner ?? '') : undefined;
      if (!organization || (target && target.project.organization !== organization)) {
        return refused('Organization not found.');
      }
      if (input.type === 'BANNER' && (!banner || !target)) {
        return refused('A banner is hidden by its name, for one target.');
      }
      const known = preferences.hidden.find(
        one => one.organization === organization && one.target === target && one.banner === banner,
      );
      if (!known) {
        preferences.hidden.unshift({
          id: hiddenId(world.viewer),
          banner,
          organization,
          target: input.type === 'BANNER' ? target : undefined,
          ago: {},
        });
      }
      return { ok: { preferences }, error: null };
    },
    showHiddenItem: (_, { input }, { world }) => {
      const preferences = preferencesOf(world, world.viewer);
      const index = preferences.hidden.findIndex(one => one.id === input.id);
      if (index < 0) {
        return refused('The hidden item does not exist.');
      }
      preferences.hidden.splice(index, 1);
      return { ok: { preferences }, error: null };
    },
  },
};
