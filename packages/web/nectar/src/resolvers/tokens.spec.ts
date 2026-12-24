import { parse } from 'graphql';
import { createNectar } from '../nectar';

const now = new Date('2026-12-16T15:20:00Z');

const Tokens = parse(/* GraphQL */ `
  query Tokens($includeExpired: Boolean) {
    organization(reference: { bySelector: { organizationSlug: "acme" } }) {
      allAccessTokens {
        edges {
          node {
            __typename
            id
            title
            firstCharacters
            expiresAt
          }
        }
      }
      members {
        edges {
          node {
            user {
              displayName
            }
            accessTokens(includeExpired: $includeExpired) {
              edges {
                node {
                  title
                  resolvedResourcePermissionGroups {
                    level
                    resolvedResourceIds
                    resolvedPermissionGroups {
                      permissions {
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
    }
  }
`);

const Create = parse(/* GraphQL */ `
  mutation Create($title: String!) {
    createPersonalAccessToken(
      input: {
        organization: { bySelector: { organizationSlug: "acme" } }
        title: $title
        expirationPeriod: ONE_WEEK
      }
    ) {
      ok {
        privateAccessKey
        createdPersonalAccessToken {
          id
          firstCharacters
          expiresAt
        }
      }
      error {
        message
        details {
          title
        }
      }
    }
  }
`);

type Answer = {
  organization: {
    allAccessTokens: {
      edges: {
        node: { __typename: string; id: string; title: string; expiresAt: string | null };
      }[];
    };
    members: {
      edges: {
        node: {
          user: { displayName: string };
          accessTokens: {
            edges: {
              node: {
                title: string;
                resolvedResourcePermissionGroups: {
                  level: string;
                  resolvedResourceIds: string[] | null;
                  resolvedPermissionGroups: { permissions: { permission: { id: string } }[] }[];
                }[];
              };
            }[];
          };
        };
      }[];
    };
  };
};

test('a personal token can do no more, and reach no further, than its member', () => {
  const { data, errors } = createNectar({ now }).query<Answer>(Tokens);
  expect(errors).toBeUndefined();

  const kai = data!.organization.members.edges.find(
    edge => edge.node.user.displayName === 'Kai Lindqvist',
  )!;
  const levels = kai.node.accessTokens.edges[0]!.node.resolvedResourcePermissionGroups;
  const granted = levels.flatMap(level =>
    level.resolvedPermissionGroups.flatMap(group =>
      group.permissions.map(one => one.permission.id),
    ),
  );

  // The token asks to publish, which a Schema reviewer cannot.
  expect(granted.sort()).toEqual(['project:describe', 'schemaCheck:approve']);
  expect(levels.find(level => level.level === 'PROJECT')?.resolvedResourceIds).toEqual([
    'acme/storefront-api',
  ]);
  expect(levels.find(level => level.level === 'SERVICE')?.resolvedResourceIds).toEqual([
    'acme/storefront-api/production/services/*',
    'acme/storefront-api/staging/services/*',
  ]);
});

test('a new token shows its key once, and runs out when it was told to', () => {
  const nectar = createNectar({ now });
  type Created = {
    createPersonalAccessToken: {
      ok: {
        privateAccessKey: string;
        createdPersonalAccessToken: { id: string; firstCharacters: string; expiresAt: string };
      } | null;
      error: { message: string; details: { title: string | null } } | null;
    };
  };

  const refused = nectar.mutate<Created>(Create, { title: 'Usage, production' });
  expect(refused.data?.createPersonalAccessToken.error?.details.title).toBe(
    'Can only contain letters, numbers, " ", "_", and "-"',
  );

  const { ok } = nectar.mutate<Created>(Create, { title: 'Release script' }).data!
    .createPersonalAccessToken;
  expect(ok!.privateAccessKey).toMatch(/^hvu1\//);
  expect(ok!.privateAccessKey.startsWith(ok!.createdPersonalAccessToken.firstCharacters)).toBe(
    true,
  );
  expect(ok!.createdPersonalAccessToken.expiresAt).toBe('2026-12-23T15:20:00.000Z');

  const all = nectar.query<Answer>(Tokens).data!.organization.allAccessTokens.edges;
  expect(all[0]!.node.id).toBe(ok!.createdPersonalAccessToken.id);
  expect(new Set(all.map(edge => edge.node.__typename)).size).toBe(3);
});
