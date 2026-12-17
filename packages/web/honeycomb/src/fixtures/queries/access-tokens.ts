import { graphql } from '../__generated__';
import type {
  OrganizationAccessTokensQuery,
  TokenExpirationPeriod,
} from '../__generated__/graphql';
import type { TokenRow } from '../../components/blocks/tokens/tokens-block';
import { nectar } from '../nectar';
import type { TokenFormFilled } from '../use-token-form';
import { dateOf, longDateOf } from './format';

/** Whether the viewer may see and change an organization's tokens, and its projects by slug. */
export const AccessTokensAccessDocument = graphql(`
  query AccessTokensAccess($organizationSlug: String!) {
    organizationBySlug(organizationSlug: $organizationSlug) {
      id
      viewerCanManageAccessTokens
      projects {
        edges {
          node {
            id
            slug
          }
        }
      }
    }
  }
`);

/** Every token of an organization. The API refuses this without the permission to manage them. */
export const OrganizationAccessTokensDocument = graphql(`
  query OrganizationAccessTokens($organizationSlug: String!) {
    organizationBySlug(organizationSlug: $organizationSlug) {
      id
      allAccessTokens(first: 20) {
        edges {
          node {
            __typename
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
            ... on OrganizationAccessToken {
              resources {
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
    }
  }
`);

export const CreateOrganizationAccessTokenDocument = graphql(`
  mutation CreateOrganizationAccessToken($input: CreateOrganizationAccessTokenInput!) {
    createOrganizationAccessToken(input: $input) {
      ok {
        privateAccessKey
        createdOrganizationAccessToken {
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

export const DeleteAccessTokenDocument = graphql(`
  mutation DeleteAccessToken($input: DeleteAccessTokenInput!) {
    deleteAccessToken(input: $input) {
      error {
        message
      }
    }
  }
`);

type Organization = NonNullable<OrganizationAccessTokensQuery['organizationBySlug']>;
type Token = Organization['allAccessTokens']['edges'][number]['node'];

/** A token as the Tokens block lists it, with what its details sheet shows. */
export type AccessTokenRow = Omit<TokenRow, 'action'> & {
  kind: 'Organization' | 'Project' | 'Personal';
  created: string;
  about?: string;
  access: string;
  permissions: readonly string[];
};

const kinds = {
  OrganizationAccessToken: 'Organization',
  ProjectAccessToken: 'Project',
  PersonalAccessToken: 'Personal',
} as const;

// "acme/storefront-api" is the project a token reaches, as the API resolves it.
const projectsOf = (token: Token) => [
  ...new Set(
    token.resolvedResourcePermissionGroups
      .filter(group => group.level === 'PROJECT')
      .flatMap(group => group.resolvedResourceIds ?? [])
      .map(id => id.split('/')[1] ?? id),
  ),
];

function accessOf(token: Token): string {
  if (token.__typename === 'OrganizationAccessToken' && token.resources.mode === 'ALL') {
    return 'All resources: every project and target, including ones created later.';
  }
  const projects = projectsOf(token);
  return projects.length > 0 ? `Selected resources: ${projects.join(', ')}.` : 'No resources.';
}

export const toTokens = (
  data: OrganizationAccessTokensQuery | undefined,
  now: Date,
): AccessTokenRow[] =>
  (data?.organizationBySlug?.allAccessTokens.edges ?? []).map(({ node: token }) => {
    const kind = kinds[token.__typename];
    const expired = token.expiresAt != null && new Date(token.expiresAt).getTime() <= now.getTime();
    const project = projectsOf(token)[0];
    return {
      id: token.id,
      title: token.title,
      kind,
      scope:
        kind === 'Organization'
          ? { label: kind }
          : {
              label: kind === 'Project' && project ? `${kind} · ${project}` : kind,
              tone: 'borage',
            },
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
      access: accessOf(token),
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

/** The token form's expiry choices, as the API names them. */
export const periods: Record<string, TokenExpirationPeriod> = {
  never: 'NEVER',
  'one-week': 'ONE_WEEK',
  'two-weeks': 'TWO_WEEKS',
  'one-month': 'ONE_MONTH',
  'six-months': 'SIX_MONTHS',
  'one-year': 'ONE_YEAR',
};

/**
 * Creates an organization token. Selected access reaches the listed lines that name one of the
 * organization's projects, each with all of its targets. Answers with the token, shown once, or
 * with why it was refused.
 */
export function createToken(
  organizationSlug: string,
  projects: ReadonlyArray<{ id: string; slug: string }>,
  filled: TokenFormFilled,
): { key?: string; refused?: string } {
  const reached = projects.filter(project =>
    filled.grants.some(grant => grant.path.split(' › ')[0] === project.slug),
  );
  const answer = nectar.mutate(CreateOrganizationAccessTokenDocument, {
    input: {
      organization: { bySelector: { organizationSlug } },
      title: filled.name,
      description: filled.about || null,
      expirationPeriod: periods[filled.expires] ?? 'NEVER',
      permissions: [...filled.allowed],
      resources:
        filled.access === 'all'
          ? { mode: 'ALL' }
          : {
              mode: 'GRANULAR',
              projects: reached.map(project => ({
                projectId: project.id,
                targets: { mode: 'ALL' as const },
              })),
            },
    },
  });
  const result = answer.data?.createOrganizationAccessToken;
  return {
    key: result?.ok?.privateAccessKey,
    refused:
      answer.errors?.[0]?.message ??
      result?.error?.details?.title ??
      result?.error?.details?.description ??
      result?.error?.message,
  };
}
