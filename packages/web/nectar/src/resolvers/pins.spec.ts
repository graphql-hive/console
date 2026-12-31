import { parse } from 'graphql';
import { createNectar } from '../nectar';

const now = new Date('2026-12-16T15:20:00Z');
const organization = { bySelector: { organizationSlug: 'acme' } };
const pinFields = /* GraphQL */ `
  fragment Pins on ViewerPins {
    ungrouped {
      id
      type
      url
      label
    }
    groups {
      id
      name
      pins {
        id
        label
        url
      }
    }
  }
`;
const Pins = parse(/* GraphQL */ `
  query Pins {
    organization(reference: { bySelector: { organizationSlug: "acme" } }) {
      viewerPins {
        ...Pins
      }
    }
  }
  ${pinFields}
`);
const mutation = (name: string, input: string) =>
  parse(/* GraphQL */ `
    mutation Change($input: ${input}!) {
      ${name}(input: $input) {
        ok {
          pins {
            ...Pins
          }
          group {
            id
          }
        }
        error {
          message
        }
      }
    }
    ${pinFields}
  `);

type Pin = { id: string; type?: string; url: string; label: string };
type Seen = { ungrouped: Pin[]; groups: Array<{ id: string; name: string; pins: Pin[] }> };

const pinsOf = (nectar: ReturnType<typeof createNectar>) =>
  (
    nectar.query<{ organization: { viewerPins: Seen } }>(Pins).data as {
      organization: { viewerPins: Seen };
    }
  ).organization.viewerPins;

test('the written pins point at real pages, and are only their owner’s', () => {
  const pins = pinsOf(createNectar({ now }));
  expect(pins.ungrouped.map(pin => pin.url)).toEqual([
    '/acme/storefront-api/production',
    '/acme/storefront-api/production?graph=public-api',
  ]);
  expect(pins.groups.map(group => [group.name, group.pins.map(pin => pin.label)])).toEqual([
    ['On-call', ['Slow answers', 'Mobile apps']],
    ['Schema review', ['users', 'billing']],
    ['Release week', ['staging']],
    ['Ideas', []],
  ]);
  expect(pins.groups[0]?.pins[0]?.url).toMatch(
    /^\/acme\/storefront-api\/production\/alerts\/[\w-]{36}$/,
  );

  expect(pinsOf(createNectar({ now, viewer: 'mira' }))).toEqual({ ungrouped: [], groups: [] });
});

test('pins move between groups, and a group takes its pins with it', () => {
  const nectar = createNectar({ now });
  const start = pinsOf(nectar);
  const onCall = start.groups[0]!;
  const loose = start.ungrouped[0]!;

  const moved = nectar.mutate<any>(mutation('movePin', 'MovePinInput'), {
    input: { organization, pinId: loose.id, groupId: onCall.id, index: 0 },
  }).data.movePin.ok.pins as Seen;
  expect(moved.groups[0]?.pins.map(pin => pin.label)).toEqual([
    'production',
    'Slow answers',
    'Mobile apps',
  ]);
  expect(moved.ungrouped).toHaveLength(1);

  nectar.mutate(mutation('deletePinGroup', 'DeletePinGroupInput'), {
    input: { organization, groupId: onCall.id },
  });
  const after = pinsOf(nectar);
  expect(after.groups.map(group => group.name)).toEqual(['Schema review', 'Release week', 'Ideas']);
  expect(JSON.stringify(after)).not.toContain('Slow answers');
});

test('a pin to a project the viewer cannot see is left out', () => {
  const nectar = createNectar({ now, viewer: 'kai' });
  const inventory = nectar.query<any>(
    parse(/* GraphQL */ `
      {
        organization(reference: { bySelector: { organizationSlug: "acme" } }) {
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
    `),
  ).data.organization.projects.edges;
  expect(inventory.map((edge: any) => edge.node.slug)).toEqual(['storefront-api']);

  const admin = createNectar({ now });
  const hidden = admin.query<any>(
    parse(/* GraphQL */ `
      {
        project(reference: { bySelector: { organizationSlug: "acme", projectSlug: "inventory" } }) {
          id
        }
      }
    `),
  ).data.project.id;
  const made = nectar.mutate<any>(mutation('createPin', 'CreatePinInput'), {
    input: {
      organization,
      type: 'PROJECT',
      url: '/acme/inventory',
      label: 'inventory',
      projectId: hidden,
    },
  }).data.createPin.ok.pins as Seen;
  expect(made.ungrouped).toEqual([]);
});
