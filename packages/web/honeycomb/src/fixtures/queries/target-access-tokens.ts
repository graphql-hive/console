import { graphql } from '../__generated__';
import type { TargetCdnTokensQuery } from '../__generated__/graphql';
import type { TokenRow } from '../../components/blocks/tokens/tokens-block';
import { tokenWords } from '../access-tokens';
import { nectar } from '../nectar';
import type { TokenFormFilled } from '../use-token-form';
import { createToken } from './access-tokens';
import { longDateOf } from './format';
import { createPersonalToken } from './profile';
import { createProjectToken } from './project-access-tokens';

/** Whether the viewer may see and change a target's tokens. */
export const TargetTokensAccessDocument = graphql(`
  query TargetTokensAccess(
    $organizationSlug: String!
    $projectSlug: String!
    $targetSlug: String!
  ) {
    organizationBySlug(organizationSlug: $organizationSlug) {
      id
      projectBySlug(projectSlug: $projectSlug) {
        id
        targetBySlug(targetSlug: $targetSlug) {
          id
          slug
          viewerCanModifyCDNAccessToken
          viewerCanModifyTargetAccessToken
        }
      }
    }
  }
`);

/** A target's CDN tokens. The API refuses this without the permission to manage them. */
export const TargetCdnTokensDocument = graphql(`
  query TargetCdnTokens($organizationSlug: String!, $projectSlug: String!, $targetSlug: String!) {
    organizationBySlug(organizationSlug: $organizationSlug) {
      id
      projectBySlug(projectSlug: $projectSlug) {
        id
        targetBySlug(targetSlug: $targetSlug) {
          id
          cdnAccessTokens(first: 20) {
            edges {
              node {
                id
                alias
                firstCharacters
                createdAt
              }
            }
          }
        }
      }
    }
  }
`);

export const CreateCdnAccessTokenDocument = graphql(`
  mutation CreateCdnAccessToken($input: CreateCdnAccessTokenInput!) {
    createCdnAccessToken(input: $input) {
      ok {
        secretAccessToken
      }
      error {
        message
      }
    }
  }
`);

export const DeleteCdnAccessTokenDocument = graphql(`
  mutation DeleteCdnAccessToken($input: DeleteCdnAccessTokenInput!) {
    deleteCdnAccessToken(input: $input) {
      error {
        message
      }
    }
  }
`);

/** The CDN tokens as the Tokens block lists them on a target. */
export const toCdnTokens = (data: TargetCdnTokensQuery | undefined): Omit<TokenRow, 'action'>[] =>
  (data?.organizationBySlug?.projectBySlug?.targetBySlug?.cdnAccessTokens.edges ?? []).map(
    ({ node: token }) => ({
      id: token.id,
      title: token.alias,
      token: tokenWords.start(token.firstCharacters),
      created: longDateOf(token.createdAt),
    }),
  );

type Place = {
  organizationSlug: string;
  projectSlug: string;
  targetSlug: string;
};

/** Creates a CDN token for a target. Answers with the token, shown once, or why it was refused. */
export function createCdnToken(
  selector: Place,
  filled: TokenFormFilled,
): { key?: string; refused?: string } {
  const answer = nectar.mutate(CreateCdnAccessTokenDocument, {
    input: { target: { bySelector: selector }, alias: filled.name },
  });
  const result = answer.data?.createCdnAccessToken;
  return {
    key: result?.ok?.secretAccessToken,
    refused: answer.errors?.[0]?.message ?? result?.error?.message ?? undefined,
  };
}

/** What New token needs to make each kind from where the sheet was opened. */
export type TokenMaker = {
  organizationSlug: string;
  /** The organization's projects, for an organization token's access. */
  projects?: ReadonlyArray<{ id: string; slug: string }>;
  /** The project, with its targets, for a project token. */
  project?: { id: string; targets: ReadonlyArray<{ id: string; slug: string }> };
  /** The target's place, for a CDN token. */
  target?: Place;
};

/** Creates a token of whatever kind New token was filled in for. */
export function createTokenOfKind(
  maker: TokenMaker,
  filled: TokenFormFilled,
): { key?: string; refused?: string } {
  switch (filled.kind) {
    case 'organization':
      return createToken(maker.organizationSlug, maker.projects ?? [], filled);
    case 'project':
      return createProjectToken(maker.project?.id ?? '', maker.project?.targets ?? [], filled);
    case 'personal':
      return createPersonalToken(filled);
    case 'cdn':
      return maker.target
        ? createCdnToken(maker.target, filled)
        : { refused: 'A CDN token is made on a target.' };
  }
}
