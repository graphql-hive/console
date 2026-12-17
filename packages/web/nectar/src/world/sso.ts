import { hash, idOf, nextOf } from './ids';
import type { Assignment, Domain, Duration, Group, Person, Provisioned } from './types';
import type { OrganizationNode, RoleNode, World } from './world';

export type MappingNode = {
  id: string;
  group: GroupNode;
  role: RoleNode;
  assigned?: readonly Assignment[];
};

export type GroupNode = {
  id: string;
  organization: OrganizationNode;
  data: Group;
  mappings: MappingNode[];
};

const groups = new WeakMap<OrganizationNode, GroupNode[]>();

/** A new mapping of a group to a role. The caller puts it in the group. */
export const mappingNode = (
  group: GroupNode,
  role: RoleNode,
  assigned: readonly Assignment[] | undefined,
): MappingNode => ({
  id: idOf('group-mapping', group.id, role.id, String(nextOf('sso-mapped'))),
  group,
  role,
  assigned,
});

/** An organization's SCIM groups, by name, with mappings a mutation can change. */
export function groupsOf(world: World, organization: OrganizationNode): GroupNode[] {
  let nodes = groups.get(organization);
  if (!nodes) {
    const roles = world.rolesOf(organization);
    nodes = (organization.data.groups ?? [])
      .map(data => {
        const group: GroupNode = {
          id: idOf('group', organization.data.slug, data.name),
          organization,
          data,
          mappings: [],
        };
        group.mappings = data.mappings.map((mapping, index) => {
          const role = roles.find(one => one.data.name === mapping.role);
          if (!role) {
            throw new Error(
              `Nectar world: the group "${data.name}" is mapped to the role "${mapping.role}", which ${organization.data.slug} does not have.`,
            );
          }
          return {
            id: idOf('group-mapping', group.id, String(index)),
            group,
            role,
            assigned: mapping.assigned,
          };
        });
        return group;
      })
      .sort((a, b) => a.data.name.localeCompare(b.data.name));
    groups.set(organization, nodes);
  }
  return nodes;
}

const confirmed = new WeakSet<Person>();

/** How SCIM manages a person for an organization, after any confirmation in the session. */
export function provisionOf(
  person: Person,
  organization?: OrganizationNode,
): Provisioned | undefined {
  const provisioned = person.provisioned;
  if (!provisioned || (organization && provisioned.by !== organization.data.slug)) {
    return undefined;
  }
  return confirmed.has(person) ? { ...provisioned, pending: false } : provisioned;
}

export const confirmProvision = (person: Person): void => {
  confirmed.add(person);
};

export type DomainNode = {
  id: string;
  integration: IntegrationNode;
  name: string;
  registered: Duration;
  verified?: Duration;
  /** The DNS record value the organization has to publish. Gone once the domain is verified. */
  challenge?: string;
};

export type IntegrationNode = {
  id: string;
  organization: OrganizationNode;
  clientId: string;
  secretEnding: string;
  tokenEndpoint: string;
  userinfoEndpoint: string;
  authorizationEndpoint: string;
  additionalScopes: readonly string[];
  userIdClaim: string | null;
  accessOnly: boolean;
  joinOnly: boolean;
  requireInvitation: boolean;
  provisioningRequired: boolean;
  verifiedDomainsRequired: boolean;
  /** Left out for the Viewer role. */
  defaultRole?: string;
  defaultAssigned?: readonly Assignment[];
  domains: DomainNode[];
};

const challengeFor = (key: string) =>
  [1, 2, 3, 4, 5, 6, 7, 8].map(seed => hash(key, seed).toString(16).padStart(8, '0')).join('');

/** A domain that still has to be proven, with the record that proves it. */
export const domainNode = (
  integration: IntegrationNode,
  data: Domain,
  fresh = false,
): DomainNode => {
  const id = idOf(
    'oidc-domain',
    integration.id,
    data.name,
    fresh ? String(nextOf('sso-registered')) : '',
  );
  return {
    id,
    integration,
    name: data.name,
    registered: data.registered,
    verified: data.verified,
    challenge: data.verified ? undefined : challengeFor(id),
  };
};

const integrations = new WeakMap<OrganizationNode, IntegrationNode | null>();

/** An organization's connection to its identity provider, as a mutation left it. */
export function integrationOf(organization: OrganizationNode): IntegrationNode | null {
  let integration = integrations.get(organization);
  if (integration === undefined) {
    const sso = organization.data.sso;
    integration = sso
      ? {
          id: idOf('oidc', organization.data.slug),
          organization,
          clientId: sso.clientId,
          secretEnding: sso.secretEnding,
          tokenEndpoint: sso.tokenEndpoint,
          userinfoEndpoint: sso.userinfoEndpoint,
          authorizationEndpoint: sso.authorizationEndpoint,
          additionalScopes: sso.additionalScopes ?? [],
          userIdClaim: sso.userIdClaim ?? 'sub',
          accessOnly: sso.accessOnly === true,
          joinOnly: sso.joinOnly === true,
          requireInvitation: sso.requireInvitation === true,
          provisioningRequired: sso.provisioningRequired === true,
          verifiedDomainsRequired: sso.verifiedDomainsRequired === true,
          defaultRole: sso.defaultRole,
          defaultAssigned: sso.defaultAssigned,
          domains: [],
        }
      : null;
    if (integration && sso) {
      const made = integration;
      made.domains = (sso.domains ?? []).map(domain => domainNode(made, domain));
    }
    integrations.set(organization, integration);
  }
  return integration;
}

export type IntegrationInput = Pick<
  IntegrationNode,
  | 'clientId'
  | 'secretEnding'
  | 'tokenEndpoint'
  | 'userinfoEndpoint'
  | 'authorizationEndpoint'
  | 'additionalScopes'
  | 'userIdClaim'
>;

export function connect(organization: OrganizationNode, input: IntegrationInput): IntegrationNode {
  const integration: IntegrationNode = {
    ...input,
    id: idOf('oidc', organization.data.slug, String(nextOf('sso-connected'))),
    organization,
    // What the API starts a new integration with.
    accessOnly: false,
    joinOnly: true,
    requireInvitation: false,
    provisioningRequired: false,
    verifiedDomainsRequired: false,
    domains: [],
  };
  integrations.set(organization, integration);
  return integration;
}

export const disconnect = (organization: OrganizationNode): void => {
  integrations.set(organization, null);
};
