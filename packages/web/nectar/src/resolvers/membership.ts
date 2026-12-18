import { GraphQLError } from 'graphql';
import type { Resolvers } from '../__generated__/types';
import { resources, written } from '../answer/assignment';
import { allowed, can } from '../answer/can';
import { connection } from '../answer/connection';
import { permissionGroupsFor } from '../answer/permissions';
import { record } from '../world/events';
import { idOf } from '../world/ids';
import {
  dropTransferTo,
  invitationDays,
  invitationNode,
  invitationsOf,
  type InvitationNode,
} from '../world/membership';
import { memberPermissionGroups } from '../world/permission-groups';
import type { Permission } from '../world/roles';
import { groupsOf, integrationOf, provisionOf } from '../world/sso';
import { ago } from '../world/time';
import type { MemberNode, OrganizationNode, RoleNode, World } from '../world/world';
import { awaitingConfirmation } from './sso';

const day = 86_400_000;

type OrganizationReference = {
  byId?: string | null;
  bySelector?: { organizationSlug: string } | null;
};

const organizationBy = (world: World, reference: OrganizationReference) =>
  world.organization(
    reference.byId != null
      ? { id: reference.byId }
      : { slug: reference.bySelector?.organizationSlug ?? '' },
  );

// SCIM manages the member, which the API then lets nobody else change.
const managed = (member: MemberNode) => {
  const provisioned = provisionOf(member.person);
  return provisioned !== undefined && !provisioned.pending;
};

// The API's id for a member is the person's.
const memberId = (member: MemberNode) => idOf('user', member.person.key);

const roleBy = (world: World, id: string | null | undefined): RoleNode | undefined =>
  world.organizations
    .flatMap(organization => world.rolesOf(organization))
    .find(role => role.id === id);

const any = (world: World, organization: OrganizationNode, permissions: readonly Permission[]) =>
  permissions.some(permission => can(world, organization, permission));

// The API's rules and wording for a role's name and description, in its order.
function roleProblems(name: string, description: string) {
  const named = name.trim();
  const described = description.trim();
  return {
    name:
      named.length < 2
        ? 'Role name must be at least 2 characters long'
        : named.length > 64
          ? 'Role name must be at most 64 characters long'
          : named[0] !== named[0]!.toUpperCase()
            ? 'Must start with a capital letter'
            : named === 'Viewer' || named === 'Admin'
              ? 'Viewer and Admin are reserved'
              : null,
    description:
      described.length < 2
        ? 'Role description must be at least 2 characters long'
        : described.length > 256
          ? 'Role description must be at most 256 characters long'
          : null,
  };
}

const assignable = new Set<string>(
  memberPermissionGroups.flatMap(group =>
    group.permissions.flatMap(permission => ('isReadOnly' in permission ? [] : [permission.id])),
  ),
);
const always = memberPermissionGroups.flatMap(group =>
  group.permissions.flatMap(permission => ('isReadOnly' in permission ? [permission.id] : [])),
);

// A role holds what was picked of what can be given, and what every member has.
const held = (picked: readonly string[]) => [
  ...always,
  ...picked.filter(permission => assignable.has(permission)),
];

function canLeave(world: World, member: MemberNode) {
  if (member.data.owner) {
    return 'Cannot leave organization as an owner';
  }
  if (member.data.providers?.includes('OIDC')) {
    return 'Cannot leave an organization as an OIDC member.';
  }
  return world.membersOf(member.organization).length > 1
    ? null
    : 'Cannot leave organization as the last member';
}

export const membershipResolvers: Resolvers = {
  Organization: {
    members: (organization, { first, after, filters }, { world }) => {
      const wanted = filters?.searchTerm?.trim().toLowerCase();
      return connection(
        world
          .membersOf(organization)
          .filter(
            member =>
              (!filters?.needsSCIMManagementConfirmation || awaitingConfirmation(member)) &&
              (!wanted ||
                member.person.displayName.toLowerCase().includes(wanted) ||
                member.person.email.toLowerCase().includes(wanted)),
          ),
        { first, after },
      );
    },
    invitations: (organization, page) => connection(invitationsOf(organization), page),
    availableMemberPermissionGroups: organization =>
      permissionGroupsFor(organization, memberPermissionGroups),
    viewerCanSeeMembers: (organization, _args, { world }) =>
      can(world, organization, 'member:describe'),
    viewerCanManageInvitations: (organization, _args, { world }) =>
      can(world, organization, 'member:modify'),
    viewerCanAssignUserRoles: (organization, _args, { world }) =>
      can(world, organization, 'member:modify'),
    viewerCanManageRoles: (organization, _args, { world }) =>
      can(world, organization, 'member:modify'),
    viewerCanDelete: (organization, _args, { world }) =>
      can(world, organization, 'organization:delete'),
    viewerCanModifySlug: (organization, _args, { world }) =>
      can(world, organization, 'organization:modifySlug'),
    viewerCanAccessSettings: (organization, _args, { world }) =>
      any(world, organization, [
        'organization:modifySlug',
        'organization:delete',
        'oidc:modify',
        'gitHubIntegration:modify',
        'slackIntegration:modify',
        'accessToken:modify',
      ]),
    viewerCanTransferOwnership: (organization, _args, { world }) =>
      world.membersOf(organization).find(member => member.data.owner)?.person === world.viewer,
    viewerCanExportAuditLogs: (organization, _args, { world }) =>
      can(world, organization, 'auditLog:export'),
    viewerCanManageAccessTokens: (organization, _args, { world }) =>
      can(world, organization, 'accessToken:modify'),
    viewerCanManagePersonalAccessTokens: (organization, _args, { world }) =>
      can(world, organization, 'personalAccessToken:modify'),
    viewerCanDescribeBilling: (organization, _args, { world }) =>
      can(world, organization, 'billing:describe'),
    viewerCanModifyBilling: (organization, _args, { world }) =>
      can(world, organization, 'billing:update'),
    viewerCanModifyGitHubIntegration: (organization, _args, { world }) =>
      can(world, organization, 'gitHubIntegration:modify'),
    viewerCanModifySlackIntegration: (organization, _args, { world }) =>
      can(world, organization, 'slackIntegration:modify'),
    viewerCanModifySchemaPolicy: (organization, _args, { world }) =>
      can(world, organization, 'schemaLinting:modifyOrganizationRules'),
    viewerCanManageSupportTickets: (organization, _args, { world }) =>
      can(world, organization, 'support:manageTickets'),
  },
  Member: {
    id: memberId,
    resourceAssignment: (member, _args, { world }) =>
      resources(world, member.organization, member.assigned),
    viewerCanRemove: (member, _args, { world }) =>
      !member.data.owner && can(world, member.organization, 'member:modify'),
    canLeaveOrganization: (member, _args, { world }) => canLeave(world, member) === null,
    authProviders: member => {
      const enforced = integrationOf(member.organization)?.accessOnly && !member.data.owner;
      return (member.data.providers ?? ['USERNAME_PASSWORD']).map(type => ({
        type,
        disabledReason:
          enforced && type !== 'OIDC'
            ? 'OIDC authentication is enforced in the organization OIDC configuration'
            : null,
      }));
    },
  },
  MemberRole: {
    canDelete: (role, _args, { world }) =>
      !role.data.locked && can(world, role.organization, 'member:modify'),
    canUpdate: (role, _args, { world }) =>
      !role.data.locked && can(world, role.organization, 'member:modify'),
    canInvite: (role, _args, { world }) => can(world, role.organization, 'member:modify'),
  },
  OrganizationInvitation: {
    email: invitation => invitation.data.email,
    createdAt: (invitation, _args, { now }) => ago(now, invitation.data.sent),
    expiresAt: (invitation, _args, { now }) =>
      new Date(
        new Date(ago(now, invitation.data.sent)).getTime() + invitationDays * day,
      ).toISOString(),
    role: (invitation, _args, { world }) => {
      const role = world
        .rolesOf(invitation.organization)
        .find(one => one.data.name === invitation.data.role);
      if (!role) {
        throw new Error(`${invitation.data.email} is invited to a role that is gone.`);
      }
      return role;
    },
  },
  Mutation: {
    inviteToOrganizationByEmail: (_, { input }, { world }) => {
      const organization = organizationBy(world, input.organization);
      if (!organization) {
        throw new Error('Organization not found.');
      }
      allowed(world, organization, 'member:modify');
      const email = input.email;
      const refused = (message: string, field: string | null = null) => ({
        ok: null,
        error: { message, inputErrors: { email: field } },
      });
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
        return refused(
          'Please check your input.',
          'Must be a valid email address, e.g. jane@example.com',
        );
      }
      if (email.length > 128) {
        return refused('Please check your input.', 'Email must be at most 128 characters long');
      }
      if (world.membersOf(organization).some(member => member.person.email === email)) {
        return refused(`User ${email} is already a member of the organization`);
      }
      const roles = world.rolesOf(organization);
      const role = input.memberRoleId
        ? roles.find(one => one.id === input.memberRoleId)
        : roles.find(one => one.data.name === 'Viewer');
      if (!role) {
        return refused('The provided member role does not exist.');
      }
      const invitations = invitationsOf(organization);
      const again = invitations.findIndex(one => one.data.email === email);
      if (again >= 0) {
        invitations.splice(again, 1);
      }
      const createdOrganizationInvitation: InvitationNode = invitationNode(
        organization,
        {
          email,
          role: role.data.name,
          sent: {},
          assigned: written(world, input.resources),
        },
        true,
      );
      invitations.unshift(createdOrganizationInvitation);
      return { ok: { createdOrganizationInvitation }, error: null };
    },
    deleteOrganizationInvitation: (_, { input }, { world }) => {
      const organization = organizationBy(world, input.organization);
      const invitations = organization ? invitationsOf(organization) : [];
      const invitation = invitations.find(one => one.data.email === input.email);
      if (!organization || !invitation) {
        return { ok: null, error: { message: 'Invitation not found' } };
      }
      allowed(world, organization, 'member:modify');
      invitations.splice(invitations.indexOf(invitation), 1);
      return { ok: { deletedOrganizationInvitationId: invitation.id }, error: null };
    },
    createMemberRole: (_, { input }, { world, now }) => {
      const organization = organizationBy(world, input.organization);
      if (!organization) {
        throw new Error('Organization not found.');
      }
      allowed(world, organization, 'member:modify');
      const inputErrors = roleProblems(input.name, input.description);
      if (inputErrors.name || inputErrors.description) {
        return { ok: null, error: { message: 'Please check your input.', inputErrors } };
      }
      const name = input.name.trim();
      if (world.rolesOf(organization).some(role => role.data.name === name)) {
        const message = 'Role name already exists. Please choose a different name.';
        return { ok: null, error: { message, inputErrors: { name: message, description: null } } };
      }
      const createdMemberRole = world.addRole(organization, {
        name,
        description: input.description.trim(),
        permissions: held(input.selectedPermissions),
      });
      record(world, organization, now, {
        type: 'ROLE_CREATED',
        metadata: { roleId: createdMemberRole.id, roleName: name },
      });
      return { ok: { createdMemberRole, updatedOrganization: organization }, error: null };
    },
    updateMemberRole: (_, { input }, { world, now }) => {
      const updatedRole = roleBy(world, input.memberRole.byId);
      if (!updatedRole) {
        return { ok: null, error: { message: 'Role not found', inputErrors: null } };
      }
      allowed(world, updatedRole.organization, 'member:modify');
      const inputErrors = roleProblems(input.name, input.description);
      if (inputErrors.name || inputErrors.description) {
        return { ok: null, error: { message: 'Please check your input.', inputErrors } };
      }
      const name = input.name.trim();
      const taken = world
        .rolesOf(updatedRole.organization)
        .some(role => role !== updatedRole && role.data.name === name);
      if (taken) {
        const message = 'Role name already exists. Please choose a different name.';
        return { ok: null, error: { message, inputErrors: { name: message, description: null } } };
      }
      if (updatedRole.data.locked) {
        return { ok: null, error: { message: 'Role not found', inputErrors: null } };
      }
      // Invitations, the groups and the default role name their role, so they follow a new name.
      groupsOf(world, updatedRole.organization);
      const integration = integrationOf(updatedRole.organization);
      if (integration?.defaultRole === updatedRole.data.name) {
        integration.defaultRole = name;
      }
      for (const invitation of invitationsOf(updatedRole.organization)) {
        if (invitation.data.role === updatedRole.data.name) {
          invitation.data = { ...invitation.data, role: name };
        }
      }
      updatedRole.data = {
        ...updatedRole.data,
        name,
        description: input.description.trim(),
        permissions: held(input.selectedPermissions),
      };
      record(world, updatedRole.organization, now, {
        type: 'ROLE_UPDATED',
        metadata: {
          roleId: updatedRole.id,
          roleName: name,
          updatedFields: JSON.stringify({
            name,
            description: updatedRole.data.description,
            permissions: updatedRole.data.permissions,
          }),
        },
      });
      return { ok: { updatedRole }, error: null };
    },
    deleteMemberRole: (_, { input }, { world, now }) => {
      const role = roleBy(world, input.memberRole.byId);
      if (!role || role.data.locked) {
        return { ok: null, error: { message: 'Role not found' } };
      }
      allowed(world, role.organization, 'member:modify');
      if (world.membersOf(role.organization).some(member => member.role === role)) {
        return { ok: null, error: { message: 'Cannot delete a role with members' } };
      }
      // The API's database holds on to a role an invitation or the default role still names,
      // which the API answers as an error of its own, and lets a group's mappings go with it.
      const named =
        invitationsOf(role.organization).some(one => one.data.role === role.data.name) ||
        integrationOf(role.organization)?.defaultRole === role.data.name;
      if (named) {
        throw new GraphQLError('Unexpected error.');
      }
      for (const group of groupsOf(world, role.organization)) {
        group.mappings = group.mappings.filter(mapping => mapping.role !== role);
      }
      world.removeRole(role);
      record(world, role.organization, now, {
        type: 'ROLE_DELETED',
        metadata: { roleId: role.id, roleName: role.data.name },
      });
      return {
        ok: { deletedMemberRoleId: role.id, updatedOrganization: role.organization },
        error: null,
      };
    },
    assignMemberRole: (_, { input }, { world, now }) => {
      const organization = organizationBy(world, input.organization);
      if (!organization) {
        throw new Error('Organization not found.');
      }
      allowed(world, organization, 'member:modify');
      const updatedMember = world
        .membersOf(organization)
        .find(member => memberId(member) === input.member.byId);
      if (!updatedMember) {
        return { ok: null, error: { message: 'The user does not exist.' } };
      }
      if (managed(updatedMember)) {
        return { ok: null, error: { message: 'Provisioned users can not be modified.' } };
      }
      const role = world.rolesOf(organization).find(one => one.id === input.memberRole.byId);
      if (!role) {
        return { ok: null, error: { message: 'Role not found' } };
      }
      const previousMemberRole = updatedMember.role;
      updatedMember.role = role;
      updatedMember.assigned = written(world, input.resources);
      record(world, organization, now, {
        type: 'ROLE_ASSIGNED',
        metadata: {
          roleId: role.id,
          updatedMember: updatedMember.person.email,
          previousMemberRole: previousMemberRole.data.name,
          userIdAssigned: idOf('user', updatedMember.person.key),
        },
      });
      return { ok: { updatedMember, previousMemberRole }, error: null };
    },
    deleteOrganizationMember: (_, { input }, { world }) => {
      const organization = world.organization({ slug: input.organizationSlug });
      if (!organization) {
        throw new Error('Organization not found.');
      }
      allowed(world, organization, 'member:modify');
      const member = world.membersOf(organization).find(one => memberId(one) === input.userId);
      if (!member) {
        throw new Error('Member not found');
      }
      if (member.data.owner) {
        throw new Error('Cannot remove the owner from the organization');
      }
      if (managed(member)) {
        throw new GraphQLError('Provisioned users can not be removed from organizations.');
      }
      dropTransferTo(member, world.membersOf(organization));
      world.removeMember(member);
      return { organization, selector: { organizationSlug: input.organizationSlug } };
    },
    leaveOrganization: (_, { input }, { world }) => {
      const organization = world.organization({ slug: input.organizationSlug });
      const member =
        organization && world.membersOf(organization).find(one => one.person === world.viewer);
      const reason = member ? canLeave(world, member) : 'Member not found';
      if (!organization || !member || reason) {
        return { ok: null, error: { message: reason ?? 'Member not found' } };
      }
      dropTransferTo(member, world.membersOf(organization));
      world.removeMember(member);
      return { ok: { organizationId: organization.id }, error: null };
    },
  },
};
