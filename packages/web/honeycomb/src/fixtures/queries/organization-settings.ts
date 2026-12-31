import { graphql } from '../__generated__';
import type { OrganizationSettingsQuery } from '../__generated__/graphql';
import { transferWords } from '../organization-settings';
import { longDateOf, timeOf } from './format';

/** What the General and Integrations settings pages show, and what the viewer may change. */
export const OrganizationSettingsDocument = graphql(`
  query OrganizationSettings($organizationSlug: String!) {
    organizationBySlug(organizationSlug: $organizationSlug) {
      id
      slug
      viewerCanModifySlug
      viewerCanDelete
      viewerCanTransferOwnership
      viewerCanModifyGitHubIntegration
      viewerCanModifySlackIntegration
      hasSlackIntegration
      hasGitHubIntegration
      gitHubIntegration {
        repositories {
          nameWithOwner
        }
      }
      me {
        id
        isOwner
        canLeaveOrganization
        authProviders {
          type
        }
      }
      pendingOwnershipTransfer {
        expiresAt
        recipient {
          id
          user {
            id
            displayName
            email
          }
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
              }
            }
          }
        }
      }
    }
  }
`);

export const UpdateOrganizationSlugDocument = graphql(`
  mutation UpdateOrganizationSlug($input: UpdateOrganizationSlugInput!) {
    updateOrganizationSlug(input: $input) {
      error {
        message
      }
    }
  }
`);

export const CancelOwnershipTransferDocument = graphql(`
  mutation CancelOwnershipTransfer($input: CancelOrganizationTransferInput!) {
    cancelOrganizationTransfer(input: $input) {
      error {
        message
      }
    }
  }
`);

export const LeaveOrganizationDocument = graphql(`
  mutation LeaveOrganization($input: OrganizationSelectorInput!) {
    leaveOrganization(input: $input) {
      error {
        message
      }
    }
  }
`);

export const DeleteOrganizationDocument = graphql(`
  mutation DeleteOrganization($selector: OrganizationSelectorInput!) {
    deleteOrganization(selector: $selector) {
      organization {
        id
      }
    }
  }
`);

export const DisconnectGitHubDocument = graphql(`
  mutation DisconnectGitHub($input: OrganizationSelectorInput!) {
    deleteGitHubIntegration(input: $input) {
      organization {
        id
      }
    }
  }
`);

export const DisconnectSlackDocument = graphql(`
  mutation DisconnectSlack($input: OrganizationSelectorInput!) {
    deleteSlackIntegration(input: $input) {
      organization {
        id
      }
    }
  }
`);

type Settings = NonNullable<OrganizationSettingsQuery['organizationBySlug']>;

/** The members ownership can go to, as the transfer form's field offers them. */
export const toTransferOptions = (data: Settings | null | undefined) =>
  (data?.members.edges ?? [])
    .filter(({ node }) => !node.isOwner && !node.user.provisionInfo?.isDisabled)
    .map(({ node }) => ({
      value: node.id,
      label: transferWords.option(node.user.displayName, node.user.email),
      name: node.user.displayName,
    }));

/** Who a waiting transfer is for and when it runs out, or nothing when none waits. */
export function toPendingTransfer(data: Settings | null | undefined) {
  const pending = data?.pendingOwnershipTransfer;
  return pending
    ? {
        name: pending.recipient.user.displayName,
        email: pending.recipient.user.email,
        expires: transferWords.expires(longDateOf(pending.expiresAt), timeOf(pending.expiresAt)),
      }
    : undefined;
}

/** Whether the viewer's account comes from the organization's single sign-on provider. */
export const signsInThroughProvider = (data: Settings | null | undefined) =>
  data?.me?.authProviders.some(provider => provider.type === 'OIDC') === true;
