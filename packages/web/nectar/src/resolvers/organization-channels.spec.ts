import { parse } from 'graphql';
import { createNectar } from '../nectar';

const now = new Date('2026-12-16T15:20:00Z');

const Channels = parse(/* GraphQL */ `
  query Channels {
    organization(reference: { bySelector: { organizationSlug: "acme" } }) {
      notificationChannels {
        id
        sendsTo
        allProjects
        hiddenProjectsCount
        metricAlertRulesCount
        viewerCanModify
        channel {
          name
          type
        }
        projects {
          id
          slug
        }
      }
      projects {
        edges {
          node {
            id
            slug
            alertChannels {
              name
            }
          }
        }
      }
    }
  }
`);
const SetProjects = parse(/* GraphQL */ `
  mutation SetProjects($input: UpdateNotificationChannelProjectsInput!) {
    updateNotificationChannelProjects(input: $input) {
      ok {
        notificationChannel {
          allProjects
          metricAlertRulesCount
          projects {
            slug
          }
        }
      }
      error {
        message
      }
    }
  }
`);

const read = (nectar: ReturnType<typeof createNectar>) => {
  const result = nectar.query<any>(Channels);
  expect(result.errors).toBeUndefined();
  const { notificationChannels, projects } = result.data.organization;
  return {
    channels: notificationChannels as any[],
    named: (name: string) => notificationChannels.find((one: any) => one.channel.name === name),
    project: (slug: string) => projects.edges.find((edge: any) => edge.node.slug === slug).node,
  };
};

test('an organization channel is the same channel each of its projects lists', () => {
  const { channels, named, project } = read(createNectar({ now }));
  expect(channels).toHaveLength(7);
  expect(named('Storefront alerts')).toMatchObject({
    allProjects: true,
    sendsTo: '#storefront-alerts',
  });
  expect(
    named('Mobile team')
      .projects.map((one: any) => one.slug)
      .sort(),
  ).toEqual(['inventory', 'storefront-api']);
  expect(named('On-call pager').sendsTo).toBe('hooks.example.com');

  expect(project('billing').alertChannels.map((one: any) => one.name)).toEqual([
    'Storefront alerts',
  ]);
  expect(project('inventory').alertChannels.map((one: any) => one.name)).toEqual([
    'Storefront alerts',
    'Mobile team',
  ]);
  expect(project('storefront-api').alertChannels).toHaveLength(7);
});

test('a project that loses a channel stops sending to it', () => {
  const nectar = createNectar({ now });
  const { named, project } = read(nectar);
  const pager = named('On-call pager');
  expect(pager.metricAlertRulesCount).toBeGreaterThan(0);

  const moved = nectar.mutate<any>(SetProjects, {
    input: { channelId: pager.id, projectIds: [project('inventory').id] },
  }).data.updateNotificationChannelProjects.ok.notificationChannel;
  expect(moved).toEqual({
    allProjects: false,
    metricAlertRulesCount: 0,
    projects: [{ slug: 'inventory' }],
  });
  expect(read(nectar).project('storefront-api').alertChannels).toHaveLength(6);
});

test('the list is closed to a member who may change alerts in no project', () => {
  // Mira reviews schemas and may not change alerts anywhere, so the list is closed to her.
  expect(createNectar({ now, viewer: 'mira' }).query(Channels).errors?.[0]?.message).toBe(
    `No access (reason: "Missing permission for performing 'alert:modify' on resource")`,
  );
});
