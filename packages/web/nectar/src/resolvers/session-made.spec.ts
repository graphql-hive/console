import { memoryStore } from '../answer/store';
import { createNectar } from '../nectar';

const now = new Date('2026-12-16T15:20:00Z');
const organization = { bySelector: { organizationSlug: 'acme' } };
const project = (projectSlug: string) => ({
  bySelector: { organizationSlug: 'acme', projectSlug },
});

const CreateProject = /* GraphQL */ `
  mutation ($slug: String!) {
    createProject(
      input: {
        organization: { bySelector: { organizationSlug: "acme" } }
        slug: $slug
        type: SINGLE
      }
    ) {
      ok {
        createdProject {
          id
        }
      }
    }
  }
`;
const RenameProject = /* GraphQL */ `
  mutation ($input: UpdateProjectSlugInput!) {
    updateProjectSlug(input: $input) {
      ok {
        updatedProject {
          id
        }
      }
    }
  }
`;
const DeleteProject = /* GraphQL */ `
  mutation ($input: DeleteProjectInput!) {
    deleteProject(input: $input) {
      ok {
        deletedProjectId
      }
    }
  }
`;
const Invite = /* GraphQL */ `
  mutation ($input: InviteToOrganizationByEmailInput!) {
    inviteToOrganizationByEmail(input: $input) {
      ok {
        createdOrganizationInvitation {
          id
          code
          role {
            id
          }
        }
      }
    }
  }
`;
const DeleteRole = /* GraphQL */ `
  mutation ($input: DeleteMemberRoleInput!) {
    deleteMemberRole(input: $input) {
      ok {
        deletedMemberRoleId
      }
      error {
        message
      }
    }
  }
`;
const CreateRole = /* GraphQL */ `
  mutation ($input: CreateMemberRoleInput!) {
    createMemberRole(input: $input) {
      ok {
        createdMemberRole {
          id
        }
      }
    }
  }
`;
const Seen = /* GraphQL */ `
  query {
    organization(reference: { bySelector: { organizationSlug: "acme" } }) {
      invitations {
        edges {
          node {
            email
          }
        }
      }
      viewerPins {
        ungrouped {
          url
          label
        }
        groups {
          pins {
            url
            label
          }
        }
      }
    }
  }
`;

const pinsOf = (nectar: ReturnType<typeof createNectar>) => {
  const { viewerPins } = (nectar.query(Seen).data as any).organization;
  return [viewerPins.ungrouped, ...viewerPins.groups.map((group: any) => group.pins)].flat();
};

test('making a slug again after a rename gives a new id, the same one on the next visit', () => {
  const store = memoryStore();
  const nectar = createNectar({ now, store });
  const made = (slug: string) =>
    (nectar.mutate(CreateProject, { slug }).data as any).createProject.ok.createdProject.id;

  const first = made('twice');
  nectar.mutate(RenameProject, { input: { project: project('twice'), slug: 'once' } });
  const second = made('twice');
  expect(second).not.toBe(first);

  const next = createNectar({ now, store });
  const found = /* GraphQL */ `
    query ($reference: ProjectReferenceInput!) {
      project(reference: $reference) {
        id
      }
    }
  `;
  expect(next.query(found, { reference: project('once') }).data).toEqual({
    project: { id: first },
  });
  expect(next.query(found, { reference: project('twice') }).data).toEqual({
    project: { id: second },
  });
});

test('a role an invitation names cannot be deleted, and inviting again is a new invitation', () => {
  const nectar = createNectar({ now });
  const role = (
    nectar.mutate(CreateRole, {
      input: { organization, name: 'Guests', description: 'Look around', selectedPermissions: [] },
    }).data as any
  ).createMemberRole.ok.createdMemberRole.id;
  const invite = () =>
    (
      nectar.mutate(Invite, {
        input: { organization, email: 'guest@example.com', memberRoleId: role },
      }).data as any
    ).inviteToOrganizationByEmail.ok.createdOrganizationInvitation;

  const first = invite();
  const second = invite();
  expect(second.id).not.toBe(first.id);
  expect(second.code).not.toBe(first.code);

  const refused = nectar.mutate(DeleteRole, { input: { memberRole: { byId: role } } });
  expect(refused.errors?.[0]?.message).toBe('Unexpected error.');
  expect(nectar.query(Seen).errors).toBeUndefined();
});

test('pins follow a project that is renamed and go with one that is deleted', () => {
  const store = memoryStore();
  const nectar = createNectar({ now, store });
  const before = pinsOf(nectar).filter(pin => pin.url.startsWith('/acme/storefront-api'));
  expect(before.length).toBeGreaterThan(0);

  nectar.mutate(RenameProject, { input: { project: project('storefront-api'), slug: 'shop' } });
  const moved = pinsOf(nectar);
  expect(moved.filter(pin => pin.url.startsWith('/acme/shop'))).toHaveLength(before.length);
  expect(moved.some(pin => pin.url.startsWith('/acme/storefront-api'))).toBe(false);
  expect(pinsOf(createNectar({ now, store }))).toEqual(moved);

  nectar.mutate(DeleteProject, { input: { project: project('shop') } });
  expect(pinsOf(nectar).some(pin => pin.url.startsWith('/acme/shop'))).toBe(false);
  expect(pinsOf(createNectar({ now, store }))).toEqual(pinsOf(nectar));
});
