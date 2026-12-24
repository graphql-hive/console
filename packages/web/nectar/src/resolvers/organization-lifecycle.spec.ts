import { parse } from 'graphql';
import { createNectar } from '../nectar';
import { invitationNode } from '../world/membership';
import { admin, viewer } from '../world/roles';
import type { WorldInput } from '../world/world';

const now = new Date('2026-12-16T15:20:00Z');
const period = { from: '2026-12-15T15:20:00Z', to: '2026-12-16T15:20:00Z' };

// Ada owns nothing here: she is invited to one organization and asked to take over another.
const world: WorldInput = {
  viewer: { person: 'ada' },
  people: [
    { key: 'ada', fullName: 'Ada Brook', displayName: 'Ada', email: 'ada@harbor.example' },
    { key: 'ben', fullName: 'Ben Castell', displayName: 'Ben', email: 'ben@harbor.example' },
  ],
  organizations: [
    {
      slug: 'harbor',
      plan: 'HOBBY',
      roles: [admin, viewer],
      members: [{ person: 'ben', role: 'Admin', owner: true }],
      invitations: [
        { email: 'ada@harbor.example', role: 'Viewer', sent: { days: 2 } },
        { email: 'late@harbor.example', role: 'Viewer', sent: { days: 9 } },
      ],
      projects: [],
    },
    {
      slug: 'quay',
      plan: 'HOBBY',
      roles: [admin, viewer],
      members: [
        { person: 'ben', role: 'Admin', owner: true },
        { person: 'ada', role: 'Viewer' },
      ],
      transfer: { to: 'ada', code: 'k3y' },
      projects: [],
    },
  ],
};
const codeOf = (slug: string, email: string) =>
  invitationNode(
    { id: '', data: world.organizations.find(one => one.slug === slug)! },
    {
      email,
      role: 'Viewer',
      sent: {},
    },
  ).code;

const Mine = parse(/* GraphQL */ `
  query Mine {
    organizations {
      nodes {
        slug
        owner {
          user {
            displayName
          }
        }
        getStarted {
          creatingProject
          invitingMembers
        }
      }
    }
  }
`);
const Create = parse(/* GraphQL */ `
  mutation Create($slug: String!) {
    createOrganization(input: { slug: $slug }) {
      ok {
        createdOrganizationPayload {
          selector {
            organizationSlug
          }
        }
      }
      error {
        message
        inputErrors {
          slug
        }
      }
    }
  }
`);
const Rename = parse(/* GraphQL */ `
  mutation Rename($input: UpdateOrganizationSlugInput!) {
    updateOrganizationSlug(input: $input) {
      ok {
        updatedOrganizationPayload {
          selector {
            organizationSlug
          }
        }
      }
      error {
        message
      }
    }
  }
`);
const Delete = parse(/* GraphQL */ `
  mutation Delete($slug: String!) {
    deleteOrganization(selector: { organizationSlug: $slug }) {
      selector {
        organizationSlug
      }
    }
  }
`);
const Invited = parse(/* GraphQL */ `
  query Invited($code: String!) {
    organizationByInviteCode(code: $code) {
      __typename
      ... on OrganizationInvitationPayload {
        name
        email
        expiresAt
        role {
          name
        }
      }
      ... on OrganizationInvitationError {
        message
        code
      }
    }
  }
`);
const Join = parse(/* GraphQL */ `
  mutation Join($code: String!) {
    joinOrganization(code: $code) {
      __typename
      ... on OrganizationPayload {
        organization {
          slug
          me {
            role {
              name
            }
          }
        }
      }
    }
  }
`);
const Asked = parse(/* GraphQL */ `
  query Asked($selector: OrganizationTransferRequestSelector!) {
    organizationTransferRequest(selector: $selector) {
      ownerName
    }
  }
`);
const Answer = parse(/* GraphQL */ `
  mutation Answer($input: AnswerOrganizationTransferRequestInput!) {
    answerOrganizationTransferRequest(input: $input) {
      ok {
        accepted
      }
      error {
        message
      }
    }
  }
`);
const Hand = parse(/* GraphQL */ `
  mutation Hand($input: RequestOrganizationTransferInput!) {
    requestOrganizationTransfer(input: $input) {
      ok {
        email
        code
      }
      error {
        message
      }
    }
  }
`);
const Members = parse(/* GraphQL */ `
  query Members($period: DateRangeInput!) {
    organization(reference: { bySelector: { organizationSlug: "acme" } }) {
      members {
        edges {
          node {
            user {
              id
              email
            }
          }
        }
      }
      emailDeliveryLog(period: $period) {
        event
        destination
      }
    }
  }
`);

const mine = (nectar: ReturnType<typeof createNectar>) =>
  (nectar.query(Mine).data as any).organizations.nodes;

describe('organizations', () => {
  test('one can be made, renamed and deleted', () => {
    const nectar = createNectar({ now });
    const before = mine(nectar).length;

    const reserved = nectar.mutate(Create, { slug: 'settings' });
    expect((reserved.data as any).createOrganization.error.inputErrors.slug).toBe(
      "Slug can't be one of the reserved names",
    );
    const taken = nectar.mutate(Create, { slug: 'acme' });
    expect((taken.data as any).createOrganization.error.message).toBe(
      'Organization slug is already taken',
    );

    expect(nectar.mutate(Create, { slug: 'orchard' }).errors).toBeUndefined();
    expect(mine(nectar).find((one: any) => one.slug === 'orchard')).toEqual({
      slug: 'orchard',
      owner: { user: { displayName: 'Sam Rivera' } },
      getStarted: { creatingProject: false, invitingMembers: false },
    });

    const renamed = nectar.mutate(Rename, {
      input: { organizationSlug: 'orchard', slug: 'grove' },
    });
    expect(
      (renamed.data as any).updateOrganizationSlug.ok.updatedOrganizationPayload.selector,
    ).toEqual({ organizationSlug: 'grove' });

    nectar.mutate(Delete, { slug: 'grove' });
    expect(mine(nectar)).toHaveLength(before);
  });

  test('an invitation lets its own address in, while it lasts', () => {
    const nectar = createNectar({ now, world });
    expect(mine(nectar).map((one: any) => one.slug)).toEqual(['quay']);

    const late = nectar.query(Invited, { code: codeOf('harbor', 'late@harbor.example') });
    expect((late.data as any).organizationByInviteCode).toMatchObject({
      message: 'Invitation is invalid or expired',
      code: 'WRONG_ACCOUNT',
    });
    const code = codeOf('harbor', 'ada@harbor.example');
    expect((nectar.query(Invited, { code }).data as any).organizationByInviteCode).toEqual({
      __typename: 'OrganizationInvitationPayload',
      name: 'harbor',
      email: 'ada@harbor.example',
      expiresAt: '2026-12-21T15:20:00.000Z',
      role: { name: 'Viewer' },
    });

    const joined = nectar.mutate(Join, { code });
    expect((joined.data as any).joinOrganization.organization).toEqual({
      slug: 'harbor',
      me: { role: { name: 'Viewer' } },
    });
    expect(mine(nectar).map((one: any) => one.slug)).toEqual(['harbor', 'quay']);
    expect((nectar.mutate(Join, { code }).data as any).joinOrganization.__typename).toBe(
      'OrganizationInvitationError',
    );
  });

  test('an organization changes hands when the member asked accepts', () => {
    const nectar = createNectar({ now, world });
    const wrong = { organizationSlug: 'quay', code: 'nope' };
    expect((nectar.query(Asked, { selector: wrong }).data as any).organizationTransferRequest).toBe(
      null,
    );
    const refused = nectar.mutate(Answer, { input: { ...wrong, accept: true } });
    expect((refused.data as any).answerOrganizationTransferRequest.error.message).toBe(
      'Failed to answer the request',
    );

    const selector = { organizationSlug: 'quay', code: 'k3y' };
    expect((nectar.query(Asked, { selector }).data as any).organizationTransferRequest).toEqual({
      ownerName: 'Ben',
    });
    const accepted = nectar.mutate(Answer, { input: { ...selector, accept: true } });
    expect((accepted.data as any).answerOrganizationTransferRequest.ok).toEqual({ accepted: true });
    expect(mine(nectar)[0].owner.user.displayName).toBe('Ada');
    expect((nectar.query(Asked, { selector }).data as any).organizationTransferRequest).toBe(null);
  });

  test('asking a member to take over emails them', () => {
    const nectar = createNectar({ now });
    const read = () => (nectar.query(Members, { period }).data as any).organization;
    const users = read().members.edges.map((edge: any) => edge.node.user);
    const sam = users.find((user: any) => user.email.startsWith('sam'));
    const other = users.find((user: any) => user !== sam);

    const self = nectar.mutate(Hand, {
      input: { organizationSlug: 'acme', userId: sam.id },
    });
    expect((self.data as any).requestOrganizationTransfer.error.message).toBe(
      'Cannot transfer ownership to yourself',
    );

    const asked = nectar.mutate(Hand, {
      input: { organizationSlug: 'acme', userId: other.id },
    });
    expect((asked.data as any).requestOrganizationTransfer.ok.email).toBe(other.email);
    expect(read().emailDeliveryLog[0]).toEqual({
      event: 'ORGANIZATION_OWNERSHIP_TRANSFER',
      destination: other.email,
    });
  });
});
