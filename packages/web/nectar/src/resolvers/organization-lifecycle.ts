import type { Resolvers } from '../__generated__/types';
import { allowed } from '../answer/can';
import { mail } from '../world/deliveries';
import { historyOf } from '../world/history';
import { idOf } from '../world/ids';
import { integrationsOf } from '../world/integrations';
import {
  askTransfer,
  endTransfer,
  invitationDays,
  invitationsOf,
  transferOf,
  type InvitationNode,
} from '../world/membership';
import { renameWithPins } from '../world/pins';
import { admin, viewer as viewerRole } from '../world/roles';
import { settingsOf } from '../world/settings';
import { rename, slugOf } from '../world/slugs';
import { ago } from '../world/time';
import { trafficOf } from '../world/traffic';
import type { OrganizationNode, World } from '../world/world';
import { invitationFor } from './extensions';

const day = 86_400_000;

// Pages of the app, which no organization may be called (`organization-config.ts` in the API).
const reservedSlugs = [
  'registry',
  'server',
  'usage',
  'graphql',
  'api',
  'auth',
  'home',
  'register',
  'login',
  'logout',
  'signup',
  'signin',
  'signout',
  'sign-up',
  'sign-in',
  'sign-out',
  'settings',
  'manage',
  'admin',
  'stats',
  'internal',
  'general',
  'dashboard',
  'index',
  'dev',
  'contact',
  'docs',
  'documentation',
  'help',
  'support',
  'faq',
  'knowledge',
  'action',
  'form',
  'make',
  'in',
  'i',
  'to',
  'from',
  'call',
  'join',
  'view',
  'new',
  'org',
];

const slugProblem = (slug: string): string | null =>
  slug.length === 0
    ? 'Organization slug is required'
    : slug.length > 50
      ? 'Slug must be at most 50 characters long'
      : !/^[a-z0-9-]+$/.test(slug)
        ? 'Slug can only contain lowercase letters, numbers and dashes'
        : reservedSlugs.includes(slug)
          ? "Slug can't be one of the reserved names"
          : null;

const payloadOf = (organization: OrganizationNode) => ({
  selector: { organizationSlug: slugOf(organization) },
  organization,
});

const bySlug = (world: World, slug: string): OrganizationNode => {
  const organization = world.organization({ slug });
  if (!organization) {
    throw new Error(`Failed to locate organization ${slug}`);
  }
  return organization;
};

const ownerOf = (world: World, organization: OrganizationNode) =>
  world.membersOf(organization).find(member => member.data.owner);

const invalid = {
  __typename: 'OrganizationInvitationError' as const,
  message: 'Invitation is invalid or expired',
};

// An invitation is the viewer's when it was sent to their address and can still be accepted.
function invitationBy(world: World, code: string, now: Date): InvitationNode | undefined {
  return world.everyOrganization
    .flatMap(organization => invitationsOf(organization))
    .find(
      one =>
        one.code === code &&
        one.data.email === world.viewer.email &&
        new Date(ago(now, one.data.sent)).getTime() + invitationDays * day > now.getTime(),
    );
}

const nameProblem = (kind: 'Display' | 'Full', name: string) =>
  name.length < 2
    ? `${kind} name must be at least 2 characters long`
    : name.length > 25
      ? `${kind} name must be at most 25 characters long`
      : null;

export const organizationLifecycleResolvers: Resolvers = {
  Query: {
    organizationByInviteCode: (_, { code }, { world, now }) => {
      const found = invitationFor(world, code, now);
      if ('problem' in found) {
        return { ...invalid, ...found.problem };
      }
      const { invitation } = found;
      const role = world
        .rolesOf(invitation.organization)
        .find(one => one.data.name === invitation.data.role);
      return {
        __typename: 'OrganizationInvitationPayload',
        name: slugOf(invitation.organization),
        email: invitation.data.email,
        role,
        expiresAt: found.expiresAt,
      };
    },
    organizationTransferRequest: (_, { selector }, { world }) => {
      const organization = bySlug(world, selector.organizationSlug);
      const transfer = transferOf(organization, world.membersOf(organization));
      const owner = ownerOf(world, organization);
      return transfer?.code === selector.code && transfer.to.person === world.viewer && owner
        ? { organization, ownerName: owner.person.displayName }
        : null;
    },
    isGitHubIntegrationFeatureEnabled: () => true,
  },
  Organization: {
    hasSlackIntegration: organization => integrationsOf(organization).slack,
    hasGitHubIntegration: organization => integrationsOf(organization).github != null,
    gitHubIntegration: organization => {
      const { github } = integrationsOf(organization);
      return github && { repositories: github.map(nameWithOwner => ({ nameWithOwner })) };
    },
    // Each step is done once the organization shows it was, whoever did it.
    getStarted: (organization, _args, { world, now }) => {
      const targets = world
        .projectsOf(organization)
        .flatMap(project => world.targetsOf(project).map(target => ({ target, project })));
      return {
        creatingProject: world.projectsOf(organization).length > 0,
        publishingSchema: targets.some(({ target }) => historyOf(target).versions.length > 0),
        checkingSchema: targets.some(({ target }) => historyOf(target).checks.length > 0),
        invitingMembers:
          world.membersOf(organization).length > 1 || invitationsOf(organization).length > 0,
        reportingOperations: targets.some(({ target }) => trafficOf(target, now).atoms.length > 0),
        enablingUsageBasedBreakingChanges: targets.some(
          ({ target, project }) =>
            settingsOf(target, world.targetsOf(project)).conditional.isEnabled,
        ),
      };
    },
  },
  Mutation: {
    createOrganization: (_, { input }, { world }) => {
      const problem = slugProblem(input.slug);
      if (problem) {
        return {
          ok: null,
          error: { message: 'Please check your input.', inputErrors: { slug: problem } },
        };
      }
      const refused = (message: string) => ({
        ok: null,
        error: { message, inputErrors: { slug: null } },
      });
      if (world.viewer.provisioned && !world.viewer.provisioned.pending) {
        return refused('Provisioned users can not create organizations.');
      }
      if (world.everyOrganization.some(one => slugOf(one) === input.slug)) {
        return refused('Organization slug is already taken');
      }
      const organization = world.addOrganization({
        slug: input.slug,
        plan: 'HOBBY',
        roles: [admin, viewerRole],
        members: [{ person: world.viewer.key, role: admin.name, owner: true }],
        projects: [],
      });
      return { ok: { createdOrganizationPayload: payloadOf(organization) }, error: null };
    },
    updateOrganizationSlug: (_, { input }, { world }) => {
      const problem = slugProblem(input.slug);
      if (problem) {
        return { ok: null, error: { message: problem } };
      }
      const organization = bySlug(world, input.organizationSlug);
      allowed(world, organization, 'organization:modifySlug');
      if (world.everyOrganization.some(one => one !== organization && slugOf(one) === input.slug)) {
        return { ok: null, error: { message: 'Organization slug is already taken' } };
      }
      renameWithPins(world, organization, () => rename(organization, input.slug));
      return { ok: { updatedOrganizationPayload: payloadOf(organization) }, error: null };
    },
    deleteOrganization: (_, { selector }, { world }) => {
      const organization = bySlug(world, selector.organizationSlug);
      allowed(world, organization, 'organization:delete');
      world.removeOrganization(organization);
      return payloadOf(organization);
    },
    joinOrganization: (_, { code }, { world, now }) => {
      if (world.viewer.provisioned && !world.viewer.provisioned.pending) {
        return {
          __typename: 'OrganizationInvitationError',
          message: 'Provisioned users can not join any other organization.',
        };
      }
      const invitation = invitationBy(world, code, now);
      if (!invitation) {
        return invalid;
      }
      const { organization, data } = invitation;
      world.addMember(organization, {
        person: world.viewer.key,
        role: data.role,
        assigned: data.assigned,
      });
      const invitations = invitationsOf(organization);
      invitations.splice(invitations.indexOf(invitation), 1);
      return { __typename: 'OrganizationPayload', ...payloadOf(organization) };
    },
    requestOrganizationTransfer: (_, { input }, { world, now }) => {
      const refused = (message: string) => ({ ok: null, error: { message } });
      if (input.userId === idOf('user', world.viewer.key)) {
        return refused('Cannot transfer ownership to yourself');
      }
      const organization = world.organization({ slug: input.organizationSlug });
      if (!organization || ownerOf(world, organization)?.person !== world.viewer) {
        throw new Error('You are not an owner or organization does not exist');
      }
      const member = world
        .membersOf(organization)
        .find(one => idOf('user', one.person.key) === input.userId);
      if (!member) {
        return refused('Member not found');
      }
      if (member.person.provisioned) {
        return refused('Can not transfer ownership to a provisioned user.');
      }
      const { code } = askTransfer(organization, member);
      mail(
        organization,
        'ORGANIZATION_OWNERSHIP_TRANSFER',
        member.person.email,
        `Organization transfer from ${world.viewer.displayName} (${slugOf(organization)})`,
        now,
      );
      return { ok: { email: member.person.email, code }, error: null };
    },
    answerOrganizationTransferRequest: (_, { input }, { world }) => {
      const organization = bySlug(world, input.organizationSlug);
      if (world.viewer.provisioned) {
        return {
          ok: null,
          error: { message: 'Can not transfer ownership to a provisioned user.' },
        };
      }
      const transfer = transferOf(organization, world.membersOf(organization));
      if (transfer?.code !== input.code || transfer.to.person !== world.viewer) {
        return { ok: null, error: { message: 'Failed to answer the request' } };
      }
      if (input.accept) {
        world.setOwner(transfer.to);
      }
      endTransfer(organization);
      return { ok: { accepted: input.accept }, error: null };
    },
    deleteSlackIntegration: (_, { input }, { world }) => {
      const organization = bySlug(world, input.organizationSlug);
      allowed(world, organization, 'slackIntegration:modify');
      integrationsOf(organization).slack = false;
      return { organization };
    },
    deleteGitHubIntegration: (_, { input }, { world }) => {
      const organization = bySlug(world, input.organizationSlug);
      allowed(world, organization, 'gitHubIntegration:modify');
      integrationsOf(organization).github = null;
      return { organization };
    },
    updateMe: (_, { input }, { world }) => {
      const inputErrors = {
        displayName: nameProblem('Display', input.displayName),
        fullName: nameProblem('Full', input.fullName),
      };
      if (inputErrors.displayName || inputErrors.fullName) {
        return { ok: null, error: { message: 'Please check your input.', inputErrors } };
      }
      Object.assign(world.viewer, { displayName: input.displayName, fullName: input.fullName });
      return { ok: { updatedUser: world.viewer }, error: null };
    },
    // The viewer is always signed in with an address that was verified.
    sendVerificationEmail: () => ({
      ok: null,
      error: {
        message: 'Your email address has already been verified.',
        emailAlreadyVerified: true,
      },
    }),
    verifyEmail: () => ({ ok: { verified: true }, error: null }),
  },
};
