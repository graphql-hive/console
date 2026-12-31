import { parse } from 'graphql';
import { createNectar } from '../nectar';

const now = new Date('2026-12-16T15:20:00Z');
const organization = { bySelector: { organizationSlug: 'acme' } };

const Membership = parse(/* GraphQL */ `
  query Membership {
    organization(reference: { bySelector: { organizationSlug: "acme" } }) {
      memberRoles {
        edges {
          node {
            id
            name
            membersCount
          }
        }
      }
      members {
        edges {
          node {
            id
            role {
              name
            }
            resourceAssignment {
              mode
              projects {
                project {
                  slug
                }
                targets {
                  mode
                  targets {
                    target {
                      slug
                    }
                  }
                }
              }
            }
            user {
              displayName
            }
          }
        }
      }
      invitations {
        edges {
          node {
            email
            createdAt
            expiresAt
            role {
              name
            }
          }
        }
      }
    }
  }
`);
const DeleteRole = parse(/* GraphQL */ `
  mutation DeleteRole($input: DeleteMemberRoleInput!) {
    deleteMemberRole(input: $input) {
      ok {
        deletedMemberRoleId
      }
      error {
        message
      }
    }
  }
`);
const Assign = parse(/* GraphQL */ `
  mutation Assign($input: AssignMemberRoleInput!) {
    assignMemberRole(input: $input) {
      ok {
        previousMemberRole {
          name
        }
      }
      error {
        message
      }
    }
  }
`);
const Invite = parse(/* GraphQL */ `
  mutation Invite($input: InviteToOrganizationByEmailInput!) {
    inviteToOrganizationByEmail(input: $input) {
      error {
        message
      }
    }
  }
`);

const read = (nectar: ReturnType<typeof createNectar>) => {
  const { data, errors } = nectar.query(Membership as never) as any;
  expect(errors).toBeUndefined();
  const nodes = (list: any) => list.edges.map((edge: any) => edge.node);
  return {
    roles: nodes(data.organization.memberRoles),
    members: nodes(data.organization.members),
    invitations: nodes(data.organization.invitations),
  };
};

test('a role with members cannot be deleted until they have another', () => {
  const nectar = createNectar({ now });
  const { roles, members } = read(nectar);
  const billing = roles.find((role: any) => role.name === 'Billing');
  const viewer = roles.find((role: any) => role.name === 'Viewer');
  const lena = members.find((member: any) => member.role.name === 'Billing');
  const remove = () =>
    (
      nectar.mutate(
        DeleteRole as never,
        { input: { memberRole: { byId: billing.id } } } as never,
      ) as any
    ).data.deleteMemberRole;

  expect(billing.membersCount).toBe(1);
  expect(remove()).toEqual({ ok: null, error: { message: 'Cannot delete a role with members' } });

  const moved = nectar.mutate(
    Assign as never,
    {
      input: {
        organization,
        member: { byId: lena.id },
        memberRole: { byId: viewer.id },
        resources: { mode: 'ALL' },
      },
    } as never,
  ) as any;

  expect(moved.data.assignMemberRole.ok.previousMemberRole.name).toBe('Billing');
  expect(remove()).toEqual({ ok: { deletedMemberRoleId: billing.id }, error: null });
  expect(read(nectar).roles.map((role: any) => role.name)).not.toContain('Billing');
});

test('a member reaches the projects and targets written for them, and an invitation lasts a week', () => {
  const nectar = createNectar({ now });
  const kai = read(nectar).members.find((member: any) => member.user.displayName.startsWith('Kai'));

  expect(kai.resourceAssignment).toEqual({
    mode: 'GRANULAR',
    projects: [
      {
        project: { slug: 'storefront-api' },
        targets: {
          mode: 'GRANULAR',
          targets: [{ target: { slug: 'production' } }, { target: { slug: 'staging' } }],
        },
      },
    ],
  });

  const invite = (email: string) =>
    (nectar.mutate(Invite as never, { input: { organization, email } } as never) as any).data
      .inviteToOrganizationByEmail.error;

  expect(invite(kai.user.displayName)?.message).toBe('Please check your input.');
  expect(invite('new.person@acme.example')).toBeNull();
  expect(read(nectar).invitations[0]).toEqual({
    email: 'new.person@acme.example',
    createdAt: '2026-12-16T15:20:00.000Z',
    expiresAt: '2026-12-23T15:20:00.000Z',
    role: { name: 'Viewer' },
  });
});
