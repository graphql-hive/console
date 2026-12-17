import type { SelectOption } from '@graphql-hive/honeycomb-primitives';
import { graphql } from '../__generated__';
import type { OrganizationMembershipQuery } from '../__generated__/graphql';
import type { GroupEntry, GroupRole } from '../../components/blocks/membership/groups-block';
import type { InvitationRow } from '../../components/blocks/membership/invitations-block';
import type { MemberEntry } from '../../components/blocks/membership/members-block';
import type { RoleEntry } from '../../components/blocks/membership/roles-block';
import type { StatGroupEntry } from '../../components/blocks/stat-group/stat-group';
import { scimMark, signIns } from '../membership';
import { nectar } from '../nectar';
import { longDateOf } from './format';

/** Everyone in an organization, its roles, groups and invitations, and what the viewer may do. */
export const OrganizationMembershipDocument = graphql(`
  query OrganizationMembership($organizationSlug: String!) {
    organizationBySlug(organizationSlug: $organizationSlug) {
      id
      slug
      viewerCanAssignUserRoles
      viewerCanManageInvitations
      viewerCanManageRoles
      viewerCanTransferOwnership
      oidcIntegration {
        id
        defaultMemberRole {
          id
        }
      }
      members(first: 200) {
        edges {
          node {
            id
            isOwner
            user {
              id
              displayName
              email
              provisionInfo {
                isDisabled
                provisioningStatus
                externalId
              }
            }
            authProviders {
              type
            }
            role {
              id
              name
            }
            resourceAssignment {
              mode
              projects {
                project {
                  id
                  slug
                }
              }
            }
            groups {
              id
              name
            }
          }
        }
      }
      memberRoles {
        edges {
          node {
            id
            name
            description
            isLocked
            canDelete
            canUpdate
            membersCount
            permissions
          }
        }
      }
      groups(first: 200) {
        edges {
          node {
            id
            name
            memberCount
            roleMappings {
              id
              role {
                id
                name
              }
              resourceAssignment {
                mode
                projects {
                  project {
                    id
                    slug
                  }
                }
              }
            }
          }
        }
      }
      invitations(first: 200) {
        edges {
          node {
            id
            email
            expiresAt
            role {
              id
              name
            }
            delivery {
              ok
              attempt
              maxAttempts
            }
          }
        }
      }
    }
  }
`);

export const RemoveMemberDocument = graphql(`
  mutation RemoveMember($input: OrganizationMemberInput!) {
    deleteOrganizationMember(input: $input) {
      organization {
        id
      }
    }
  }
`);

export const AssignMemberRoleDocument = graphql(`
  mutation AssignMemberRole($input: AssignMemberRoleInput!) {
    assignMemberRole(input: $input) {
      error {
        message
      }
    }
  }
`);

export const ConfirmScimManagementDocument = graphql(`
  mutation ConfirmScimManagement($input: ConfirmSCIMManagementForMemberInput!) {
    confirmSCIMManagementForMember(input: $input) {
      error {
        message
      }
    }
  }
`);

export const RequestOwnershipTransferDocument = graphql(`
  mutation RequestOwnershipTransfer($input: RequestOrganizationTransferInput!) {
    requestOrganizationTransfer(input: $input) {
      error {
        message
      }
    }
  }
`);

export const InviteMemberDocument = graphql(`
  mutation InviteMember($input: InviteToOrganizationByEmailInput!) {
    inviteToOrganizationByEmail(input: $input) {
      error {
        message
        inputErrors {
          email
        }
      }
    }
  }
`);

export const DeleteInvitationDocument = graphql(`
  mutation DeleteInvitation($input: DeleteOrganizationInvitationInput!) {
    deleteOrganizationInvitation(input: $input) {
      error {
        message
      }
    }
  }
`);

export const CreateRoleDocument = graphql(`
  mutation CreateRole($input: CreateMemberRoleInput!) {
    createMemberRole(input: $input) {
      error {
        message
      }
    }
  }
`);

export const UpdateRoleDocument = graphql(`
  mutation UpdateRole($input: UpdateMemberRoleInput!) {
    updateMemberRole(input: $input) {
      error {
        message
      }
    }
  }
`);

export const DeleteRoleDocument = graphql(`
  mutation DeleteRole($input: DeleteMemberRoleInput!) {
    deleteMemberRole(input: $input) {
      error {
        message
      }
    }
  }
`);

export const AddGroupRoleDocument = graphql(`
  mutation AddGroupRole($input: AddGroupMappingToGroupInput!) {
    addGroupMappingToGroup(input: $input) {
      error {
        message
      }
    }
  }
`);

export const UpdateGroupRoleDocument = graphql(`
  mutation UpdateGroupRole($input: UpdateGroupMappingInput!) {
    updateGroupMapping(input: $input) {
      error {
        message
      }
    }
  }
`);

export const RemoveGroupRoleDocument = graphql(`
  mutation RemoveGroupRole($input: RemoveGroupMappingInput!) {
    removeGroupMapping(input: $input) {
      error {
        message
      }
    }
  }
`);

/** Invites an address to a role on everything. Answers with why it was refused, if it was. */
export function invite(organizationSlug: string, email: string, memberRoleId?: string) {
  const answer = nectar.mutate(InviteMemberDocument, {
    input: {
      organization: { bySelector: { organizationSlug } },
      email,
      memberRoleId,
      resources: { mode: 'ALL' },
    },
  });
  const error = answer.data?.inviteToOrganizationByEmail.error;
  return answer.errors?.[0]?.message ?? error?.inputErrors.email ?? error?.message;
}

type Membership = NonNullable<OrganizationMembershipQuery['organizationBySlug']>;
type Assignment = Membership['members']['edges'][number]['node']['resourceAssignment'];

const plural = (count: number, one: string) => `${count} ${one}${count === 1 ? '' : 's'}`;
const everywhere = (assignment: Assignment) => assignment.mode === 'ALL';
const projectCount = (assignment: Assignment) => assignment.projects?.length ?? 0;

/** A member as the Members block lists them, with what the screen needs to act on the row. */
export type MembershipMember = Omit<MemberEntry, 'actions'> & {
  owner: boolean;
  roleId: string;
};

export const toMembers = (data: Membership | null | undefined): MembershipMember[] =>
  (data?.members.edges ?? []).map(({ node: member }) => {
    const { user } = member;
    const provision = user.provisionInfo;
    const managed = provision?.provisioningStatus === 'active';
    const signIn = member.authProviders
      .map(provider => signIns[provider.type])
      .find(mark => mark !== undefined);
    const shared = {
      id: member.id,
      name: user.displayName,
      email: user.email,
      signIn,
      owner: member.isOwner,
      roleId: member.role.id,
    };
    if (provision?.isDisabled) {
      return {
        ...shared,
        scim: scimMark(user.displayName, provision.externalId),
        off: { label: 'Disabled' },
        role: 'Disabled',
        access: 'Turned off in your identity provider',
      };
    }
    if (managed) {
      return {
        ...shared,
        scim: scimMark(user.displayName, provision?.externalId ?? ''),
        role: 'Set by groups',
        access: member.groups.map(group => group.name).join(', ') || 'No groups yet',
      };
    }
    return {
      ...shared,
      review: provision ? 'SCIM match to review' : undefined,
      role: member.isOwner ? 'Owner' : member.role.name,
      access: everywhere(member.resourceAssignment)
        ? 'All resources'
        : projectCount(member.resourceAssignment) === 0
          ? 'No projects'
          : plural(projectCount(member.resourceAssignment), 'project'),
    };
  });

export function toMembershipStats(data: Membership | null | undefined): StatGroupEntry[] {
  const members = toMembers(data);
  const roles = data?.memberRoles?.edges ?? [];
  const groups = data?.groups.edges.length ?? 0;
  return [
    {
      label: 'Members',
      value: members.length,
      change: `${members.filter(member => member.scim).length} managed by SCIM`,
    },
    {
      label: 'Roles in use',
      value: roles.filter(({ node }) => node.membersCount > 0).length,
      change: `of ${plural(roles.length, 'role')}`,
    },
    { label: 'Groups', value: groups, change: groups === 0 ? 'none synced' : 'synced by SCIM' },
    {
      label: 'Invitations',
      value: data?.invitations?.edges.length ?? 0,
      change: 'waiting to be accepted',
    },
  ];
}

const sentence = (text: string) => text.replace(/\.$/, '');

/** A role as the Roles block lists it, with what its menu and its forms start from. */
export type MembershipRole = Omit<RoleEntry, 'actions'> & {
  description: string;
  system: boolean;
  canDelete: boolean;
  canUpdate: boolean;
  permissions: readonly string[];
};

export const toRoles = (data: Membership | null | undefined): MembershipRole[] =>
  (data?.memberRoles?.edges ?? []).map(({ node: role }) => {
    const tags = [
      ...(role.isLocked ? ['System'] : []),
      ...(data?.oidcIntegration?.defaultMemberRole.id === role.id ? ['SSO default'] : []),
    ];
    return {
      id: role.id,
      name: role.name,
      tags: tags.length > 0 ? tags : undefined,
      description: sentence(role.description),
      members: role.membersCount,
      system: role.isLocked,
      canDelete: role.canDelete,
      canUpdate: role.canUpdate,
      permissions: role.permissions,
    };
  });

/** The roles as a role field offers them. */
export const toRoleOptions = (data: Membership | null | undefined): SelectOption[] =>
  toRoles(data).map(role => ({ value: role.id, label: role.name, description: role.description }));

const scopeOf = (assignment: Assignment) =>
  everywhere(assignment) ? 'on all resources' : `on ${plural(projectCount(assignment), 'project')}`;

/** What a group's Roles cell says: its one role and where, or how many. */
export const rolesSummary = (roles: readonly GroupRole[]) =>
  roles.length === 0
    ? 'No role yet'
    : roles.length === 1
      ? `${roles[0]!.role} ${roles[0]!.scope}`
      : `${roles.length} roles`;

/** A group's role, which is a mapping with its own id, and the role it gives. */
export type MembershipGroupRole = GroupRole & { roleId: string };

export const toGroups = (
  data: Membership | null | undefined,
): (GroupEntry & { roles: readonly MembershipGroupRole[] })[] =>
  (data?.groups.edges ?? []).map(({ node: group }) => {
    const roles = group.roleMappings.map(mapping => ({
      id: mapping.id,
      roleId: mapping.role.id,
      role: mapping.role.name,
      scope: scopeOf(mapping.resourceAssignment),
    }));
    return {
      id: group.id,
      name: group.name,
      summary: rolesSummary(roles),
      members: group.memberCount,
      roles,
    };
  });

export const toInvitations = (
  data: Membership | null | undefined,
  now: Date,
): Omit<InvitationRow, 'actions'>[] =>
  (data?.invitations?.edges ?? []).map(({ node: invitation }) => {
    const { delivery } = invitation;
    return {
      id: invitation.id,
      email: invitation.email,
      role: invitation.role.name,
      emailStatus: !delivery
        ? { tone: 'neutral', label: 'No delivery record' }
        : delivery.ok
          ? { tone: 'success', label: 'Sent' }
          : {
              tone: 'danger',
              label: `Failed, attempt ${delivery.attempt} of ${delivery.maxAttempts}`,
            },
      expires: longDateOf(invitation.expiresAt),
      expired: new Date(invitation.expiresAt).getTime() < now.getTime(),
    };
  });
