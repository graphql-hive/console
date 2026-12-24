import { graphql } from '../__generated__';
import type { TargetRegistryTokensQuery } from '../__generated__/graphql';
import type { RegistryToken } from '../../components/blocks/settings/registry-tokens-block';
import { registryTokenWords } from '../target-settings';
import { timeAgo } from './format';

/** What a target's Settings page shows and what the viewer may change there. */
export const TargetSettingsDocument = graphql(`
  query TargetSettings($organizationSlug: String!, $projectSlug: String!, $targetSlug: String!) {
    organizationBySlug(organizationSlug: $organizationSlug) {
      id
      projectBySlug(projectSlug: $projectSlug) {
        id
        targetBySlug(targetSlug: $targetSlug) {
          id
          slug
          viewerCanModifySettings
          viewerCanModifyTargetAccessToken
          viewerCanDelete
        }
      }
    }
  }
`);

/** The legacy registry tokens a target still has. Asked apart, since it needs its own permission. */
export const TargetRegistryTokensDocument = graphql(`
  query TargetRegistryTokens($selector: TargetSelectorInput!) {
    tokens(selector: $selector) {
      nodes {
        id
        name
        alias
        lastUsedAt
      }
    }
  }
`);

export const UpdateTargetSlugDocument = graphql(`
  mutation UpdateTargetSlug($input: UpdateTargetSlugInput!) {
    updateTargetSlug(input: $input) {
      error {
        message
      }
    }
  }
`);

export const DeleteTargetDocument = graphql(`
  mutation DeleteTarget($input: DeleteTargetInput!) {
    deleteTarget(input: $input) {
      error {
        message
      }
    }
  }
`);

export const RevokeRegistryTokenDocument = graphql(`
  mutation RevokeRegistryToken($input: DeleteTokensInput!) {
    deleteTokens(input: $input) {
      deletedTokens
    }
  }
`);

/** The tokens as the Legacy registry tokens block lists them. The API no longer says what one may do. */
export const toRegistryTokens = (
  data: TargetRegistryTokensQuery | undefined,
  now: Date,
): RegistryToken[] =>
  (data?.tokens.nodes ?? []).map(token => ({
    id: token.id,
    name: token.name,
    token: token.alias,
    access: registryTokenWords.noAccess,
    lastUsed: token.lastUsedAt ? timeAgo(token.lastUsedAt, now) : registryTokenWords.notUsed,
  }));
