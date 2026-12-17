import { graphql } from '../__generated__';
import type { ProjectAccessTokensQuery } from '../__generated__/graphql';
import type { TokenRow } from '../../components/blocks/tokens/tokens-block';
import { nectar } from '../nectar';
import type { TokenFormFilled } from '../use-token-form';
import { periods } from './access-tokens';
import { dateOf, longDateOf } from './format';

/** Whether the viewer may see and change a project's tokens, and its targets by slug. */
export const ProjectTokensAccessDocument = graphql(`
  query ProjectTokensAccess($organizationSlug: String!, $projectSlug: String!) {
    organizationBySlug(organizationSlug: $organizationSlug) {
      id
      projectBySlug(projectSlug: $projectSlug) {
        id
        slug
        viewerCanManageProjectAccessTokens
        targets {
          edges {
            node {
              id
              slug
            }
          }
        }
      }
    }
  }
`);

/** A project's own tokens. The API refuses this without the permission to manage them. */
export const ProjectAccessTokensDocument = graphql(`
  query ProjectAccessTokens($organizationSlug: String!, $projectSlug: String!) {
    organizationBySlug(organizationSlug: $organizationSlug) {
      id
      projectBySlug(projectSlug: $projectSlug) {
        id
        accessTokens(first: 20) {
          edges {
            node {
              id
              title
              description
              firstCharacters
              createdAt
              expiresAt
              resolvedResourcePermissionGroups {
                level
                resolvedResourceIds
                resolvedPermissionGroups {
                  permissions {
                    isGranted
                    permission {
                      id
                    }
                  }
                }
              }
            }
          }
        }
      }
    }
  }
`);

export const CreateProjectAccessTokenDocument = graphql(`
  mutation CreateProjectAccessToken($input: CreateProjectAccessTokenInput!) {
    createProjectAccessToken(input: $input) {
      ok {
        privateAccessKey
        createdProjectAccessToken {
          id
        }
      }
      error {
        message
        details {
          title
          description
        }
      }
    }
  }
`);

type Project = NonNullable<
  NonNullable<ProjectAccessTokensQuery['organizationBySlug']>['projectBySlug']
>;
type Token = Project['accessTokens']['edges'][number]['node'];

/** A project token as the Tokens block lists it, with what its details sheet shows. */
export type ProjectTokenRow = Omit<TokenRow, 'action'> & {
  created: string;
  about?: string;
  access: string;
  permissions: readonly string[];
};

// "acme/storefront-api/production" is a target a token reaches, as the API resolves it.
const targetsOf = (token: Token) => [
  ...new Set(
    token.resolvedResourcePermissionGroups
      .filter(group => group.level === 'TARGET')
      .flatMap(group => group.resolvedResourceIds ?? [])
      .map(id => id.split('/')[2] ?? id),
  ),
];

export const toProjectTokens = (
  data: ProjectAccessTokensQuery | undefined,
  now: Date,
): ProjectTokenRow[] =>
  (data?.organizationBySlug?.projectBySlug?.accessTokens.edges ?? []).map(({ node: token }) => {
    const expired = token.expiresAt != null && new Date(token.expiresAt).getTime() <= now.getTime();
    const targets = targetsOf(token);
    return {
      id: token.id,
      title: token.title,
      token: `${token.firstCharacters}••••`,
      expires:
        token.expiresAt == null
          ? 'Never'
          : expired
            ? `Expired ${dateOf(token.expiresAt)}`
            : longDateOf(token.expiresAt),
      expired,
      created: longDateOf(token.createdAt),
      about: token.description ?? undefined,
      access:
        targets.length > 0
          ? `Targets of this project: ${targets.join(', ')}.`
          : 'Every target of this project, including ones created later.',
      permissions: [
        ...new Set(
          token.resolvedResourcePermissionGroups.flatMap(group =>
            group.resolvedPermissionGroups.flatMap(permissions =>
              permissions.permissions
                .filter(permission => permission.isGranted)
                .map(permission => permission.permission.id),
            ),
          ),
        ),
      ],
    };
  });

/**
 * Creates a project token. Selected access reaches the listed lines that name one of the project's
 * targets, each whole. Answers with the token, shown once, or with why it was refused.
 */
export function createProjectToken(
  projectId: string,
  targets: ReadonlyArray<{ id: string; slug: string }>,
  filled: TokenFormFilled,
): { key?: string; refused?: string } {
  const reached = targets.filter(target =>
    filled.grants.some(grant => grant.path.split(' › ').includes(target.slug)),
  );
  const answer = nectar.mutate(CreateProjectAccessTokenDocument, {
    input: {
      project: { byId: projectId },
      title: filled.name,
      description: filled.about || null,
      expirationPeriod: periods[filled.expires] ?? 'NEVER',
      permissions: [...filled.allowed],
      resources:
        filled.access === 'all'
          ? { mode: 'ALL' }
          : {
              mode: 'GRANULAR',
              targets: reached.map(target => ({
                targetId: target.id,
                services: { mode: 'ALL' as const },
                appDeployments: { mode: 'ALL' as const },
              })),
            },
    },
  });
  const result = answer.data?.createProjectAccessToken;
  return {
    key: result?.ok?.privateAccessKey,
    refused:
      answer.errors?.[0]?.message ??
      result?.error?.details?.title ??
      result?.error?.details?.description ??
      result?.error?.message ??
      undefined,
  };
}
