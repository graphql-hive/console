import { createModule } from 'graphql-modules';
import { GroupMemberStore } from './providers/group-member-store';
import { GroupRoleAssignmentStore } from './providers/group-role-assignment-store';
import { GroupStore } from './providers/group-store';
import { Groups } from './providers/groups';
import { OrganizationAccessTokens } from './providers/organization-access-tokens';
import { OrganizationAccessTokensCache } from './providers/organization-access-tokens-cache';
import { OrganizationManager } from './providers/organization-manager';
import { OrganizationMemberRoles } from './providers/organization-member-roles';
import { OrganizationMembers } from './providers/organization-members';
import { OrganizationStore } from './providers/organization-store';
import { ProvisionedUsersStore } from './providers/provisioned-users-store';
import { ResourceAssignments } from './providers/resource-assignments';
import { ResourceSelector } from './providers/resource-selector';
import { resolvers } from './resolvers.generated';
import typeDefs from './module.graphql';

export const organizationModule = createModule({
  id: 'organization',
  dirname: __dirname,
  typeDefs,
  resolvers,
  providers: [
    OrganizationMemberRoles,
    OrganizationMembers,
    OrganizationManager,
    OrganizationStore,
    OrganizationAccessTokens,
    ResourceAssignments,
    OrganizationAccessTokensCache,
    ResourceSelector,
    GroupStore,
    GroupMemberStore,
    GroupRoleAssignmentStore,
    Groups,
    ProvisionedUsersStore,
  ],
});
