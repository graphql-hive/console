import type { Resolvers } from '../__generated__/types';
import { resources, written } from '../answer/assignment';
import { allowed, can } from '../answer/can';
import { connection } from '../answer/connection';
import { idOf } from '../world/ids';
import {
  confirmProvision,
  connect,
  disconnect,
  domainNode,
  groupsOf,
  integrationOf,
  mappingNode,
  provisionOf,
  type DomainNode,
  type GroupNode,
  type IntegrationNode,
  type MappingNode,
} from '../world/sso';
import { ago } from '../world/time';
import type { MemberNode, OrganizationNode, RoleNode, World } from '../world/world';

const everyGroup = (world: World): GroupNode[] =>
  world.organizations.flatMap(organization => groupsOf(world, organization));

const mappingBy = (world: World, id: string): MappingNode | undefined =>
  everyGroup(world)
    .flatMap(group => group.mappings)
    .find(mapping => mapping.id === id);

const roleIn = (world: World, organization: OrganizationNode, id: string): RoleNode | undefined =>
  world.rolesOf(organization).find(role => role.id === id);

const integrationBy = (world: World, id: string): IntegrationNode | undefined =>
  world.organizations
    .flatMap(organization => integrationOf(organization) ?? [])
    .find(integration => integration.id === id);

const domainBy = (world: World, id: string): DomainNode | undefined =>
  world.organizations
    .flatMap(organization => integrationOf(organization)?.domains ?? [])
    .find(domain => domain.id === id);

/** Whether SCIM is still waiting for someone to confirm it should manage a member. */
export const awaitingConfirmation = (member: MemberNode) =>
  provisionOf(member.person, member.organization)?.pending === true;

const missing = { ok: null, error: { message: 'Integration not found.' } };
const noDomain = { ok: null, error: { message: 'Domain not found.' } };

// The API's rules and wording for what an integration is set up with.
const between = (value: string, max: number) =>
  value.trim().length < 3
    ? 'Must be at least 3 characters long'
    : value.trim().length > max
      ? `Can not be longer than ${max} characters`
      : null;

const scopeLike = (value: string) =>
  value.length === 0
    ? 'Must not be empty'
    : value.length > 50
      ? 'Can not be longer than 50 characters'
      : /^[a-z0-9](?:[a-z0-9.:/_-]*[a-z0-9])?$/.test(value)
        ? null
        : 'Must be a valid scope';

function endpoint(value: string) {
  try {
    new URL(value.trim());
    return null;
  } catch {
    return 'Must be a valid OAuth API url';
  }
}

const scopes = (values: readonly string[]) =>
  values.map(value => scopeLike(value.toLowerCase())).find(problem => problem !== null) ??
  (values.length > 20 ? 'Can not be more than 20 items' : null);

type Settings = {
  clientId?: string | null;
  clientSecret?: string | null;
  tokenEndpoint?: string | null;
  userinfoEndpoint?: string | null;
  authorizationEndpoint?: string | null;
  additionalScopes?: readonly string[] | null;
  userIdClaim?: string | null;
};

/** What is wrong with each setting given. One left out is not looked at. */
function settingProblems(input: Settings) {
  const checked = <Value>(
    value: Value | null | undefined,
    check: (value: Value) => string | null,
  ) => (value == null ? null : check(value));
  const details = {
    clientId: checked(input.clientId, value => between(value, 100)),
    clientSecret: checked(input.clientSecret, value => between(value, 200)),
    tokenEndpoint: checked(input.tokenEndpoint, endpoint),
    userinfoEndpoint: checked(input.userinfoEndpoint, endpoint),
    authorizationEndpoint: checked(input.authorizationEndpoint, endpoint),
    additionalScopes: checked(input.additionalScopes, scopes),
  };
  const claim = checked(input.userIdClaim, value => scopeLike(value.trim()));
  return Object.values(details).some(problem => problem !== null) || claim ? details : null;
}

const ending = (secret: string) => secret.trim().slice(-4);

export const ssoResolvers: Resolvers = {
  User: {
    // Someone an organization provisioned stays in it.
    canSwitchOrganization: person => !person.provisioned || person.isAdmin === true,
    provisionInfo: person => {
      const provision = provisionOf(person);
      return provision
        ? {
            isDisabled: provision.disabled === true,
            provisioningStatus: provision.pending ? 'pendingConfirmation' : 'active',
            externalId: provision.externalId,
          }
        : null;
    },
  },
  Member: {
    groups: (member, _args, { world }) =>
      groupsOf(world, member.organization).filter(group =>
        group.data.members.includes(member.person.key),
      ),
  },
  Organization: {
    viewerCanManageOIDCIntegration: (organization, _args, { world }) =>
      can(world, organization, 'oidc:modify'),
    viewerCanManageSCIM: (organization, _args, { world }) =>
      can(world, organization, 'oidc:modify') && organization.data.scim === true,
    oidcIntegration: organization => integrationOf(organization),
    pendingSCIMManagementConfirmationsCount: (organization, _args, { world }) =>
      world.membersOf(organization).filter(awaitingConfirmation).length,
    groups: (organization, { first, after, filters }, { world }) => {
      const wanted = filters?.searchTerm?.trim().toLowerCase();
      return connection(
        groupsOf(world, organization).filter(
          group => !wanted || group.data.name.toLowerCase().includes(wanted),
        ),
        { first, after },
      );
    },
    group: (organization, { id }, { world }) =>
      groupsOf(world, organization).find(group => group.id === id) ?? null,
  },
  Group: {
    name: group => group.data.name,
    createdAt: (group, _args, { now }) => ago(now, group.data.created),
    roleMappings: group => group.mappings,
    roleMappingCount: group => group.mappings.length,
    memberCount: (group, _args, { world }) =>
      world
        .membersOf(group.organization)
        .filter(member => group.data.members.includes(member.person.key)).length,
  },
  GroupRoleMapping: {
    resourceAssignment: (mapping, _args, { world }) =>
      resources(world, mapping.group.organization, mapping.assigned),
  },
  OIDCIntegration: {
    clientSecretPreview: integration => integration.secretEnding,
    additionalScopes: integration => [...integration.additionalScopes],
    oidcUserJoinOnly: integration => integration.joinOnly,
    oidcUserAccessOnly: integration => integration.accessOnly,
    userProvisioningRequired: integration => integration.provisioningRequired,
    oidcForVerifiedDomainsRequired: integration => integration.verifiedDomainsRequired,
    defaultMemberRole: (integration, _args, { world }) => {
      const role = world
        .rolesOf(integration.organization)
        .find(one => one.data.name === (integration.defaultRole ?? 'Viewer'));
      if (!role) {
        throw new Error(`Default role not found (organization=${integration.organization.id})`);
      }
      return role;
    },
    defaultResourceAssignment: (integration, _args, { world }) =>
      integration.defaultAssigned
        ? resources(world, integration.organization, integration.defaultAssigned)
        : null,
    registeredDomains: integration => integration.domains,
  },
  OIDCIntegrationDomain: {
    domainName: domain => domain.name,
    createdAt: (domain, _args, { now }) => ago(now, domain.registered),
    verifiedAt: (domain, _args, { now }) => (domain.verified ? ago(now, domain.verified) : null),
    challenge: domain =>
      domain.challenge
        ? {
            recordType: 'TXT',
            recordName: `_hive-challenge.${domain.name}`,
            recordValue: domain.challenge,
          }
        : null,
  },
  Mutation: {
    confirmSCIMManagementForMember: (_, { input }, { world }) => {
      const reference = input.organization;
      const organization = world.organization(
        reference.byId != null
          ? { id: reference.byId }
          : { slug: reference.bySelector?.organizationSlug ?? '' },
      );
      if (!organization) {
        throw new Error("Missing permission for performing 'member:modify' on resource");
      }
      allowed(world, organization, 'member:modify');
      const member = world
        .membersOf(organization)
        .find(one => idOf('user', one.person.key) === input.member.byId);
      if (!member || !awaitingConfirmation(member)) {
        return {
          ok: null,
          error: { message: 'Pending SCIM provisioning conflict not found.' },
        };
      }
      confirmProvision(member.person);
      return { ok: { confirmedMember: member }, error: null };
    },
    addGroupMappingToGroup: (_, { input }, { world }) => {
      const group = everyGroup(world).find(one => one.id === input.groupId);
      if (!group) {
        return { ok: null, error: { message: 'Group not found.' } };
      }
      allowed(world, group.organization, 'member:modify');
      const role = roleIn(world, group.organization, input.roleId);
      if (!role) {
        return { ok: null, error: { message: 'Role not found.' } };
      }
      group.mappings.push(mappingNode(group, role, written(world, input.assignedResources)));
      return { ok: { group }, error: null };
    },
    updateGroupMapping: (_, { input }, { world }) => {
      const mapping = mappingBy(world, input.groupMappingId);
      if (!mapping) {
        return { ok: null, error: { message: 'Could not find group mapping.' } };
      }
      allowed(world, mapping.group.organization, 'member:modify');
      if (input.roleId != null) {
        const role = roleIn(world, mapping.group.organization, input.roleId);
        if (!role) {
          return { ok: null, error: { message: 'Could not find role.' } };
        }
        mapping.role = role;
      }
      if (input.assignedResources) {
        mapping.assigned = written(world, input.assignedResources);
      }
      return { ok: { group: mapping.group }, error: null };
    },
    removeGroupMapping: (_, { input }, { world }) => {
      const mapping = mappingBy(world, input.groupMappingId);
      if (!mapping) {
        return { ok: null, error: { message: 'Group mapping not found.' } };
      }
      allowed(world, mapping.group.organization, 'member:modify');
      mapping.group.mappings.splice(mapping.group.mappings.indexOf(mapping), 1);
      return { ok: { group: mapping.group }, error: null };
    },
    createOIDCIntegration: (_, { input }, { world }) => {
      const organization = world.organization({ id: input.organizationId });
      if (!organization) {
        throw new Error(`Failed to locate organization ${input.organizationId}`);
      }
      allowed(world, organization, 'oidc:modify');
      const details = settingProblems(input);
      if (details) {
        return { ok: null, error: { message: 'Failed to create OIDC Integration.', details } };
      }
      if (integrationOf(organization)) {
        return {
          ok: null,
          error: {
            message: 'An OIDC integration already exists for this organization.',
            details: {
              clientId: null,
              clientSecret: null,
              tokenEndpoint: null,
              userinfoEndpoint: null,
              authorizationEndpoint: null,
              additionalScopes: null,
            },
          },
        };
      }
      const created = connect(organization, {
        clientId: input.clientId.trim(),
        secretEnding: ending(input.clientSecret),
        tokenEndpoint: input.tokenEndpoint.trim(),
        userinfoEndpoint: input.userinfoEndpoint.trim(),
        authorizationEndpoint: input.authorizationEndpoint.trim(),
        additionalScopes: input.additionalScopes.map(scope => scope.toLowerCase()),
        userIdClaim: input.userIdClaim?.trim() ?? null,
      });
      return { ok: { createdOIDCIntegration: created, organization }, error: null };
    },
    updateOIDCIntegration: (_, { input }, { world }) => {
      const integration = integrationBy(world, input.oidcIntegrationId);
      if (!integration) {
        return {
          ok: null,
          error: {
            message: 'Integration not found.',
            details: {
              clientId: null,
              clientSecret: null,
              tokenEndpoint: null,
              userinfoEndpoint: null,
              authorizationEndpoint: null,
              additionalScopes: null,
            },
          },
        };
      }
      allowed(world, integration.organization, 'oidc:modify');
      const details = settingProblems(input);
      if (details) {
        return { ok: null, error: { message: "Couldn't update integration.", details } };
      }
      integration.clientId = input.clientId?.trim() ?? integration.clientId;
      integration.secretEnding = input.clientSecret
        ? ending(input.clientSecret)
        : integration.secretEnding;
      integration.tokenEndpoint = input.tokenEndpoint?.trim() ?? integration.tokenEndpoint;
      integration.userinfoEndpoint = input.userinfoEndpoint?.trim() ?? integration.userinfoEndpoint;
      integration.authorizationEndpoint =
        input.authorizationEndpoint?.trim() ?? integration.authorizationEndpoint;
      integration.additionalScopes =
        input.additionalScopes?.map(scope => scope.toLowerCase()) ?? integration.additionalScopes;
      integration.userIdClaim = input.userIdClaim?.trim() ?? integration.userIdClaim;
      return { ok: { updatedOIDCIntegration: integration }, error: null };
    },
    deleteOIDCIntegration: (_, { input }, { world }) => {
      const integration = integrationBy(world, input.oidcIntegrationId);
      if (!integration) {
        return missing;
      }
      allowed(world, integration.organization, 'oidc:modify');
      disconnect(integration.organization);
      return { ok: { organization: integration.organization }, error: null };
    },
    updateOIDCRestrictions: (_, { input }, { world }) => {
      const integration = integrationBy(world, input.oidcIntegrationId);
      if (!integration) {
        return missing;
      }
      allowed(world, integration.organization, 'oidc:modify');
      if (input.userProvisioningRequired === true && !integration.organization.data.scim) {
        return { ok: null, error: { message: 'SCIM provisioning is disabled.' } };
      }
      integration.joinOnly = input.oidcUserJoinOnly ?? integration.joinOnly;
      integration.accessOnly = input.oidcUserAccessOnly ?? integration.accessOnly;
      integration.requireInvitation = input.requireInvitation ?? integration.requireInvitation;
      integration.provisioningRequired =
        input.userProvisioningRequired ?? integration.provisioningRequired;
      integration.verifiedDomainsRequired =
        input.oidcForVerifiedDomainsRequired ?? integration.verifiedDomainsRequired;
      return { ok: { updatedOIDCIntegration: integration }, error: null };
    },
    updateOIDCDefaultMemberRole: (_, { input }, { world }) => {
      const integration = integrationBy(world, input.oidcIntegrationId);
      if (!integration) {
        return missing;
      }
      if (!can(world, integration.organization, 'member:modify')) {
        return {
          ok: null,
          error: { message: 'You do not have permission to update the default member role.' },
        };
      }
      allowed(world, integration.organization, 'oidc:modify');
      const role = roleIn(world, integration.organization, input.defaultMemberRoleId);
      if (!role) {
        throw new Error('Role does not exist');
      }
      integration.defaultRole = role.data.name;
      return { ok: { updatedOIDCIntegration: integration }, error: null };
    },
    updateOIDCDefaultResourceAssignment: (_, { input }, { world }) => {
      const integration = integrationBy(world, input.oidcIntegrationId);
      if (!integration) {
        return missing;
      }
      allowed(world, integration.organization, 'oidc:modify');
      integration.defaultAssigned = written(world, input.resources);
      return { ok: { updatedOIDCIntegration: integration }, error: null };
    },
    registerOIDCDomain: (_, { input }, { world }) => {
      const integration = integrationBy(world, input.oidcIntegrationId);
      if (!integration) {
        return missing;
      }
      allowed(world, integration.organization, 'oidc:modify');
      const name = input.domainName.trim();
      if (
        name.length < 3 ||
        name.length > 255 ||
        !/^[a-z0-9]+([-.]{1}[a-z0-9]+)*\.[a-z]+$/.test(name)
      ) {
        return { ok: null, error: { message: 'Invalid FQDN provided.' } };
      }
      if (integration.domains.some(domain => domain.name === name)) {
        return {
          ok: null,
          error: { message: 'This domain has already been registered for this organization.' },
        };
      }
      const domain = domainNode(integration, { name, registered: {} }, true);
      integration.domains.push(domain);
      return {
        ok: { createdOIDCIntegrationDomain: domain, oidcIntegration: integration },
        error: null,
      };
    },
    deleteOIDCDomain: (_, { input }, { world }) => {
      const domain = domainBy(world, input.oidcDomainId);
      if (!domain) {
        return noDomain;
      }
      const integration = domain.integration;
      allowed(world, integration.organization, 'oidc:modify');
      integration.domains.splice(integration.domains.indexOf(domain), 1);
      return {
        ok: { deletedOIDCIntegrationId: domain.id, oidcIntegration: integration },
        error: null,
      };
    },
    requestOIDCDomainChallenge: (_, { input }, { world }) => {
      const domain = domainBy(world, input.oidcDomainId);
      if (!domain) {
        return noDomain;
      }
      allowed(world, domain.integration.organization, 'oidc:modify');
      if (domain.verified) {
        return { ok: null, error: { message: 'Domain is already verified.' } };
      }
      // A challenge in nectar never runs out, so there is always one already.
      return { ok: null, error: { message: 'A challenge already exists.' } };
    },
    // Nectar has no DNS to look in: the record is taken to be there.
    verifyOIDCDomainChallenge: (_, { input }, { world }) => {
      const domain = domainBy(world, input.oidcDomainId);
      if (!domain) {
        return noDomain;
      }
      allowed(world, domain.integration.organization, 'oidc:modify');
      if (!domain.challenge) {
        return { ok: null, error: { message: 'Pending challenge not found.' } };
      }
      domain.verified = {};
      domain.challenge = undefined;
      return { ok: { verifiedOIDCIntegrationDomain: domain }, error: null };
    },
  },
};
