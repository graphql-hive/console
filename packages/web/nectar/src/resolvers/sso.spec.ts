import { parse } from 'graphql';
import { createNectar } from '../nectar';
import { admin, viewer } from '../world/roles';
import type { WorldInput } from '../world/world';

const now = new Date('2026-12-16T15:20:00Z');

// An organization that signs in through its own provider, which also keeps its members and groups.
const world: WorldInput = {
  viewer: { person: 'ada' },
  people: [
    { key: 'ada', fullName: 'Ada Brook', displayName: 'Ada Brook', email: 'ada@harbor.example' },
    {
      key: 'ben',
      fullName: 'Ben Castell',
      displayName: 'Ben Castell',
      email: 'ben@harbor.example',
      provisioned: { by: 'harbor', externalId: '00u-ben' },
    },
    {
      key: 'cleo',
      fullName: 'Cleo Darrow',
      displayName: 'Cleo Darrow',
      email: 'cleo@harbor.example',
      provisioned: { by: 'harbor', externalId: '00u-cleo', pending: true },
    },
  ],
  organizations: [
    {
      slug: 'harbor',
      plan: 'ENTERPRISE',
      scim: true,
      roles: [admin, viewer],
      members: [
        { person: 'ada', role: 'Admin', owner: true },
        {
          person: 'ben',
          role: 'Viewer',
          providers: ['OIDC'],
          tokens: [{ title: 'Ben local', created: { days: 2 } }],
        },
        { person: 'cleo', role: 'Viewer', providers: ['USERNAME_PASSWORD', 'OIDC'] },
      ],
      sso: {
        clientId: 'harbor-console',
        secretEnding: 'x9Qd',
        tokenEndpoint: 'https://id.harbor.example/oauth2/token',
        userinfoEndpoint: 'https://id.harbor.example/oauth2/userinfo',
        authorizationEndpoint: 'https://id.harbor.example/oauth2/authorize',
        accessOnly: true,
        domains: [{ name: 'harbor.example', registered: { days: 3 } }],
      },
      groups: [
        {
          name: 'Platform',
          created: { weeks: 4 },
          members: ['ben'],
          mappings: [{ role: 'Admin', assigned: [{ project: 'api' }] }],
        },
      ],
      projects: [
        {
          slug: 'api',
          type: 'SINGLE',
          created: { weeks: 20 },
          targets: [{ slug: 'production' }],
        },
      ],
    },
  ],
};

const SignIn = parse(/* GraphQL */ `
  query SignIn {
    organization(reference: { bySelector: { organizationSlug: "harbor" } }) {
      pendingSCIMManagementConfirmationsCount
      oidcIntegration {
        id
        registeredDomains {
          id
          verifiedAt
          challenge {
            recordName
          }
        }
      }
      members {
        edges {
          node {
            id
            user {
              displayName
              provisionInfo {
                provisioningStatus
              }
            }
            authProviders {
              type
              disabledReason
            }
            groups {
              name
            }
            accessTokens {
              edges {
                node {
                  resolvedResourcePermissionGroups {
                    level
                    resolvedResourceIds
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

type Answer = {
  organization: {
    pendingSCIMManagementConfirmationsCount: number;
    oidcIntegration: {
      id: string;
      registeredDomains: {
        id: string;
        verifiedAt: string | null;
        challenge: { recordName: string } | null;
      }[];
    };
    members: {
      edges: {
        node: {
          id: string;
          user: { displayName: string; provisionInfo: { provisioningStatus: string } | null };
          authProviders: { type: string; disabledReason: string | null }[];
          groups: { name: string }[];
          accessTokens: {
            edges: {
              node: {
                resolvedResourcePermissionGroups: {
                  level: string;
                  resolvedResourceIds: string[] | null;
                }[];
              };
            }[];
          };
        };
      }[];
    };
  };
};

const read = (nectar: ReturnType<typeof createNectar>) => {
  const { data, errors } = nectar.query<Answer>(SignIn);
  expect(errors).toBeUndefined();
  const organization = data!.organization;
  const member = (name: string) =>
    organization.members.edges.find(edge => edge.node.user.displayName === name)!.node;
  return { organization, member };
};

test('a member SCIM manages gets what their groups give, and sign-in is held to the provider', () => {
  const { member } = read(createNectar({ now, world }));

  // Ben is a Viewer, and his group makes him an Admin of one project.
  expect(
    member('Ben Castell').accessTokens.edges[0]!.node.resolvedResourcePermissionGroups.find(
      group => group.level === 'TARGET',
    )?.resolvedResourceIds,
  ).toEqual(['harbor/api/*']);

  expect(member('Cleo Darrow').authProviders).toEqual([
    {
      type: 'USERNAME_PASSWORD',
      disabledReason: 'OIDC authentication is enforced in the organization OIDC configuration',
    },
    { type: 'OIDC', disabledReason: null },
  ]);
  expect(member('Ada Brook').authProviders[0]?.disabledReason).toBeNull();
});

test('confirming SCIM for a member and verifying a domain both clear what was waiting', () => {
  const nectar = createNectar({ now, world });
  const before = read(nectar);
  const domain = before.organization.oidcIntegration.registeredDomains[0]!;
  expect(before.organization.pendingSCIMManagementConfirmationsCount).toBe(1);
  expect(domain.challenge?.recordName).toBe('_hive-challenge.harbor.example');

  const confirm = parse(/* GraphQL */ `
    mutation Confirm($member: ID!) {
      confirmSCIMManagementForMember(
        input: {
          organization: { bySelector: { organizationSlug: "harbor" } }
          member: { byId: $member }
        }
      ) {
        error {
          message
        }
      }
    }
  `);
  const verify = parse(/* GraphQL */ `
    mutation Verify($domain: ID!) {
      verifyOIDCDomainChallenge(input: { oidcDomainId: $domain }) {
        error {
          message
        }
      }
    }
  `);
  const cleo = before.member('Cleo Darrow').id;
  type Confirmed = { confirmSCIMManagementForMember: { error: { message: string } | null } };

  expect(
    nectar.mutate<Confirmed>(confirm, { member: cleo }).data?.confirmSCIMManagementForMember.error,
  ).toBeNull();
  expect(
    nectar.mutate<Confirmed>(confirm, { member: cleo }).data?.confirmSCIMManagementForMember.error
      ?.message,
  ).toBe('Pending SCIM provisioning conflict not found.');
  expect(nectar.mutate(verify, { domain: domain.id }).errors).toBeUndefined();

  const after = read(nectar);
  expect(after.organization.pendingSCIMManagementConfirmationsCount).toBe(0);
  expect(after.member('Cleo Darrow').user.provisionInfo?.provisioningStatus).toBe('active');
  expect(after.organization.oidcIntegration.registeredDomains[0]).toMatchObject({
    verifiedAt: now.toISOString(),
    challenge: null,
  });
});
