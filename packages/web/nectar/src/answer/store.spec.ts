import { createNectar } from '../nectar';
import { demoWorld } from '../world';
import { memoryStore } from './store';

const now = new Date('2026-12-16T15:20:00Z');
const organization = { bySelector: { organizationSlug: 'acme' } };

const Seen = /* GraphQL */ `
  query Seen {
    organization(reference: { bySelector: { organizationSlug: "acme" } }) {
      projects {
        edges {
          node {
            slug
          }
        }
      }
      viewerPins {
        groups {
          id
          name
        }
      }
    }
  }
`;
const CreateProject = /* GraphQL */ `
  mutation CreateProject($slug: String!) {
    createProject(
      input: {
        organization: { bySelector: { organizationSlug: "acme" } }
        slug: $slug
        type: SINGLE
      }
    ) {
      ok {
        createdProject {
          slug
        }
      }
    }
  }
`;
const CreateGroup = /* GraphQL */ `
  mutation CreateGroup($input: CreatePinGroupInput!) {
    createPinGroup(input: $input) {
      ok {
        group {
          id
        }
      }
    }
  }
`;
const RenameGroup = /* GraphQL */ `
  mutation RenameGroup($input: UpdatePinGroupInput!) {
    updatePinGroup(input: $input) {
      ok {
        group {
          id
        }
      }
    }
  }
`;

const seen = (nectar: ReturnType<typeof createNectar>) => {
  const data = (nectar.query(Seen).data as any).organization;
  return {
    projects: data.projects.edges.map((edge: any) => edge.node.slug) as string[],
    groups: data.viewerPins.groups.map((group: any) => [group.id, group.name]) as string[][],
  };
};

/** A visit that makes a project and a pin group, then renames the group by the id it was given. */
const visit = (store = memoryStore()) => {
  const nectar = createNectar({ now, store });
  nectar.mutate(CreateProject, { slug: 'kept' });
  const made = nectar.mutate(CreateGroup, { input: { organization, name: 'First name' } });
  const id = (made.data as any).createPinGroup.ok.group.id;
  nectar.mutate(RenameGroup, { input: { organization, groupId: id, name: 'Second name' } });
  return { store, nectar, id };
};

test('what the visitor changed is there on the next visit, under the same ids', () => {
  const written = JSON.stringify(demoWorld);
  const { store, nectar, id } = visit();
  const next = createNectar({ now: new Date('2026-12-19T09:00:00Z'), store });

  expect(seen(next)).toEqual(seen(nectar));
  expect(seen(next).projects).toContain('kept');
  expect(seen(next).groups).toContainEqual([id, 'Second name']);
  // A change is made to the session's world and never to what the world is written as.
  expect(JSON.stringify(demoWorld)).toBe(written);
});

test('changes are dropped after a week, for another world, and on reset', () => {
  const fresh = seen(createNectar({ now }));

  const { store, nectar } = visit();
  expect(seen(createNectar({ now: new Date('2026-12-24T15:20:00Z'), store }))).toEqual(fresh);

  const other = { ...demoWorld, organizations: demoWorld.organizations.slice(0, 2) };
  expect(seen(createNectar({ now, store, world: other })).projects).not.toContain('kept');

  nectar.reset();
  expect(seen(nectar)).toEqual(fresh);
  expect(store.read()).toBe(null);
  expect(seen(createNectar({ now, store }))).toEqual(fresh);
});

test('a change that no longer fits is passed over, and the ones after it are still made', () => {
  const { store } = visit();
  const kept = JSON.parse(store.read()!);
  kept.changes.unshift(
    { as: 'nobody', document: CreateProject, variables: { slug: 'by-nobody' } },
    { as: 'sam', document: 'mutation { thisFieldIsGone }' },
  );
  store.write(JSON.stringify(kept));

  const { projects, groups } = seen(createNectar({ now, store }));
  expect(projects).toContain('kept');
  expect(projects).not.toContain('by-nobody');
  expect(groups.map(group => group[1])).toContain('Second name');
});

test('two sessions on one page give ids of their own, and each visit gets its ids back', () => {
  const store = memoryStore();
  const group = (nectar: ReturnType<typeof createNectar>, name: string) =>
    (nectar.mutate(CreateGroup, { input: { organization, name } }).data as any).createPinGroup.ok
      .group.id as string;

  const kept = createNectar({ now, store });
  const other = createNectar({ now });
  const first = group(kept, 'One');
  group(other, 'Elsewhere');
  const second = group(kept, 'Two');

  expect(first).not.toBe(second);
  expect(seen(createNectar({ now, store })).groups).toEqual(
    expect.arrayContaining([
      [first, 'One'],
      [second, 'Two'],
    ]),
  );
});

test('a mutation that ran is kept even when it answered with an error', () => {
  const store = memoryStore();
  const nectar = createNectar({ now, store, viewer: 'kim' });
  expect(nectar.mutate(CreateProject, { slug: 'refused' }).errors).toBeDefined();
  expect(JSON.parse(store.read()!).changes).toHaveLength(1);
  expect(nectar.mutate('mutation { thisFieldIsGone }').errors).toBeDefined();
  expect(JSON.parse(store.read()!).changes).toHaveLength(1);
});
