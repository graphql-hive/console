import type { SelectOption } from '@graphql-hive/honeycomb-primitives';
import { graphql } from '../__generated__';
import type { OrganizationSingleSignOnQuery } from '../__generated__/graphql';
import type { JoiningRule } from '../../components/blocks/single-sign-on/joining-block';
import type { ScimDecision } from '../../components/blocks/single-sign-on/scim-block';
import type { VerifiedDomain } from '../../components/blocks/single-sign-on/verified-domains-block';
import { joiningRules } from '../organization-settings';

/** An organization's OpenID Connect provider, its domains and rules, and what SCIM has synced. */
export const OrganizationSingleSignOnDocument = graphql(`
  query OrganizationSingleSignOn($organizationSlug: String!) {
    organizationBySlug(organizationSlug: $organizationSlug) {
      id
      slug
      viewerCanManageOIDCIntegration
      viewerCanManageSCIM
      oidcIntegration {
        id
        clientId
        tokenEndpoint
        userinfoEndpoint
        authorizationEndpoint
        oidcUserJoinOnly
        oidcUserAccessOnly
        requireInvitation
        userProvisioningRequired
        oidcForVerifiedDomainsRequired
        defaultMemberRole {
          id
          name
        }
        registeredDomains {
          id
          domainName
          verifiedAt
        }
      }
      memberRoles {
        edges {
          node {
            id
            name
            description
          }
        }
      }
      members(first: 200) {
        edges {
          node {
            id
            user {
              id
              provisionInfo {
                provisioningStatus
              }
            }
          }
        }
      }
      groups(first: 200) {
        edges {
          node {
            id
          }
        }
      }
    }
  }
`);

export const ConnectProviderDocument = graphql(`
  mutation ConnectProvider($input: CreateOIDCIntegrationInput!) {
    createOIDCIntegration(input: $input) {
      error {
        message
        details {
          clientId
          clientSecret
          tokenEndpoint
          userinfoEndpoint
          authorizationEndpoint
        }
      }
    }
  }
`);

export const UpdateProviderDocument = graphql(`
  mutation UpdateProvider($input: UpdateOIDCIntegrationInput!) {
    updateOIDCIntegration(input: $input) {
      error {
        message
        details {
          clientId
          clientSecret
          tokenEndpoint
          userinfoEndpoint
          authorizationEndpoint
        }
      }
    }
  }
`);

export const DisconnectProviderDocument = graphql(`
  mutation DisconnectProvider($input: DeleteOIDCIntegrationInput!) {
    deleteOIDCIntegration(input: $input) {
      error {
        message
      }
    }
  }
`);

export const UpdateSignInRulesDocument = graphql(`
  mutation UpdateSignInRules($input: UpdateOIDCRestrictionsInput!) {
    updateOIDCRestrictions(input: $input) {
      error {
        message
      }
    }
  }
`);

export const UpdateDefaultRoleDocument = graphql(`
  mutation UpdateDefaultRole($input: UpdateOIDCDefaultMemberRoleInput!) {
    updateOIDCDefaultMemberRole(input: $input) {
      error {
        message
      }
    }
  }
`);

export const VerifyDomainDocument = graphql(`
  mutation VerifyDomain($input: VerifyOIDCDomainChallengeInput!) {
    verifyOIDCDomainChallenge(input: $input) {
      error {
        message
      }
    }
  }
`);

type SingleSignOn = NonNullable<OrganizationSingleSignOnQuery['organizationBySlug']>;
type Provider = NonNullable<SingleSignOn['oidcIntegration']>;

/** A domain row without its button, and whether it still waits to be verified. */
export const toDomains = (
  provider: Provider | null | undefined,
): (Omit<VerifiedDomain, 'action'> & { pending: boolean })[] =>
  (provider?.registeredDomains ?? []).map(domain => ({
    id: domain.id,
    domain: domain.domainName,
    status: domain.verifiedAt
      ? { tone: 'success', label: 'Verified' }
      : { tone: 'warning', label: 'Pending' },
    pending: !domain.verifiedAt,
  }));

// The API's name for each joining rule the page draws.
const ruleFields = {
  'sso-only': 'oidcUserJoinOnly',
  'require-sso': 'oidcUserAccessOnly',
  'invited-only': 'requireInvitation',
} as const;

export const ruleField = (id: string) => ruleFields[id as keyof typeof ruleFields];

export const toJoiningRules = (provider: Provider | null | undefined): JoiningRule[] =>
  joiningRules.map(rule => {
    const field = ruleField(rule.id);
    return { ...rule, on: provider && field ? provider[field] : rule.on };
  });

export const toDefaultRoleOptions = (data: SingleSignOn | null | undefined): SelectOption[] =>
  (data?.memberRoles?.edges ?? []).map(({ node }) => ({
    value: node.id,
    label: node.name,
    description: node.description.replace(/\.$/, ''),
  }));

const count = (many: number, one: string) => `${many} ${one}${many === 1 ? '' : 's'}`;

/** What SCIM decides, with how much of it the identity provider has synced. */
export function toScimDecisions(data: SingleSignOn | null | undefined): ScimDecision[] {
  const users = (data?.members.edges ?? []).filter(
    ({ node }) => node.user.provisionInfo != null,
  ).length;
  return [
    { id: 'accounts', what: 'Who has an account', now: `Synced, ${count(users, 'user')}` },
    {
      id: 'groups',
      what: 'Groups',
      now: `Synced, ${count(data?.groups.edges.length ?? 0, 'group')}`,
    },
    { id: 'roles', what: 'Roles and resources', now: 'Assigned through groups' },
  ];
}
