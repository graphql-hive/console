import { parse } from 'graphql';
import { createNectar } from '../nectar';

const now = new Date('2026-12-16T15:20:00Z');
const period = { from: '2026-12-02T15:20:00Z', to: '2026-12-16T15:20:00Z' };
const project = { bySelector: { organizationSlug: 'acme', projectSlug: 'storefront-api' } };
const selector = { organizationSlug: 'acme', projectSlug: 'storefront-api' };

const Channels = parse(/* GraphQL */ `
  query Channels($project: ProjectReferenceInput!, $period: DateRangeInput!) {
    project(reference: $project) {
      alerts {
        id
        type
        channel {
          name
        }
        target {
          slug
        }
      }
      alertChannels {
        id
        name
        disabledAt
        deliveryHealth {
          status
          lastSuccessAt
          lastFailureAt
          lastStatusCode
          lastStatusText
          failingSince
        }
        deliveryStats(period: $period) {
          totalDeliveries
          totalFailures
          deliveriesOverTime(resolution: 14) {
            value
          }
          failuresOverTime(resolution: 14) {
            value
          }
        }
        deliveryLog(period: $period, limit: 200) {
          timestamp
          event
          destination
          ok
          statusCode
          attempt
          maxAttempts
          metadata
        }
      }
    }
  }
`);
const Enable = parse(/* GraphQL */ `
  mutation Enable($input: EnableAlertChannelInput!) {
    enableAlertChannel(input: $input) {
      ok {
        enabledAlertChannel {
          id
        }
      }
    }
  }
`);
const AddChannel = parse(/* GraphQL */ `
  mutation AddChannel($input: AddAlertChannelInput!) {
    addAlertChannel(input: $input) {
      ok {
        addedAlertChannel {
          id
        }
      }
    }
  }
`);
const Notify = parse(/* GraphQL */ `
  mutation Notify($add: AddAlertInput!, $test: TestDeliveryChannelInput!) {
    addAlert(input: $add) {
      ok {
        addedAlert {
          id
        }
      }
    }
    testDeliveryChannel(input: $test) {
      ok {
        idempotencyKey
      }
      error {
        message
      }
    }
  }
`);
const Emails = parse(/* GraphQL */ `
  query Emails($period: DateRangeInput!) {
    organization(reference: { bySelector: { organizationSlug: "acme" } }) {
      viewerEmailDeliveryVisibility {
        events
        isLimited
      }
      emailDeliveryHealth {
        lastSuccessAt
        lastFailureAt
      }
      emailDeliveryStats(period: $period) {
        totalDeliveries
        totalFailures
      }
      emailDeliveryLog(period: $period) {
        event
        destination
        ok
      }
      invitations {
        edges {
          node {
            email
            createdAt
            delivery {
              timestamp
              ok
              statusCode
              attempt
              maxAttempts
            }
          }
        }
      }
    }
  }
`);

const sum = (points: Array<{ value: number }>) =>
  points.reduce((total, point) => total + point.value, 0);

function read(nectar: ReturnType<typeof createNectar>) {
  const result = nectar.query(Channels, { project, period });
  expect(result.errors).toBeUndefined();
  const { alerts, alertChannels } = (result.data as any).project;
  const channel = (name: string) => alertChannels.find((one: any) => one.name === name);
  return { alerts, alertChannels, channel };
}

describe('channel deliveries', () => {
  test('a channel is told about the schema changes and alerts it is set up for', () => {
    const { alerts, alertChannels, channel } = read(createNectar({ now }));

    expect(alerts.every((alert: any) => alert.type === 'SCHEMA_CHANGE_NOTIFICATIONS')).toBe(true);
    expect(alerts.map((alert: any) => `${alert.target.slug}: ${alert.channel.name}`)).toContain(
      'development: Mobile guild',
    );

    const slack = channel('Storefront alerts');
    expect(slack.deliveryHealth.status).toBe('HEALTHY');
    expect(slack.deliveryLog.every((one: any) => one.ok && one.destination === slack.id)).toBe(
      true,
    );
    expect(new Set(slack.deliveryLog.map((one: any) => one.event))).toEqual(
      new Set(['SCHEMA_CHANGE', 'METRIC_ALERT']),
    );
    expect(slack.deliveryLog[0].metadata.event_type).toBeDefined();
    expect(channel('On-call pager').deliveryLog[0].metadata['Hive-Event']).toBe('metric_alert');

    for (const one of alertChannels) {
      const { totalDeliveries, totalFailures, deliveriesOverTime, failuresOverTime } =
        one.deliveryStats;
      expect(sum(deliveriesOverTime)).toBe(totalDeliveries);
      expect(sum(failuresOverTime)).toBe(totalFailures);
      expect(one.deliveryLog).toHaveLength(Math.min(200, totalDeliveries));
    }
  });

  test('a failing channel is retried until it is turned off', () => {
    const { channel } = read(createNectar({ now }));

    const failing = channel('Release notes bot');
    expect(failing.deliveryHealth).toMatchObject({
      status: 'FAILING',
      // The orders publish, four hours before the billing one.
      lastSuccessAt: '2026-12-15T11:20:00.000Z',
      lastStatusCode: 503,
      lastStatusText: 'Service Unavailable',
      // The billing publish a day before, the first it was told of after it broke.
      failingSince: '2026-12-15T15:20:00.000Z',
    });
    expect(
      failing.deliveryLog.every(
        (one: any) => one.ok === one.timestamp < failing.deliveryHealth.failingSince,
      ),
    ).toBe(true);
    expect(Math.max(...failing.deliveryLog.map((one: any) => one.attempt))).toBeGreaterThan(10);

    const off = channel('Loyalty sync');
    expect(off.deliveryHealth.status).toBe('FAILING');
    expect(off.deliveryLog.length).toBeGreaterThan(0);
    expect(off.deliveryLog.every((one: any) => one.timestamp < off.disabledAt)).toBe(true);
    // Turned off two days after its first failure, as the API does.
    expect(new Date(off.disabledAt).getTime()).toBe(
      new Date(off.deliveryHealth.failingSince).getTime() + 2 * 86_400_000,
    );
  });

  test('a channel turned back on, and a new one, start with nothing held against them', () => {
    const nectar = createNectar({ now });
    const off = read(nectar).channel('Loyalty sync');

    nectar.mutate(Enable, { input: { channelId: off.id } });
    const made = nectar.mutate(AddChannel, {
      input: {
        ...selector,
        name: 'New hook',
        type: 'WEBHOOK',
        webhook: { endpoint: 'https://a.example/hook' },
      },
    });
    expect(made.errors).toBeUndefined();

    const { channel } = read(nectar);
    expect(channel('Loyalty sync').deliveryHealth.status).toBe('UNKNOWN');
    expect(channel('New hook').deliveryLog.map((one: any) => one.event)).toEqual([
      'CHANNEL_CONFIRMATION',
    ]);
    expect(channel('New hook').deliveryHealth.status).toBe('HEALTHY');
  });

  test('a test goes where it is sent, and a failing channel refuses it', () => {
    const nectar = createNectar({ now });
    const { channel, alerts } = read(nectar);
    const failing = channel('Release notes bot');

    const result = nectar.mutate(Notify, {
      add: {
        ...selector,
        targetSlug: 'staging',
        channelId: failing.id,
        type: 'SCHEMA_CHANGE_NOTIFICATIONS',
      },
      test: {
        channelId: failing.id,
        destination: { webhook: { endpoint: 'https://ci.example.com/hooks/schema-changes' } },
      },
    });

    expect(result.errors).toBeUndefined();
    expect((result.data as any).testDeliveryChannel.error.message).toBe('503 Service Unavailable');
    expect(read(nectar).alerts).toHaveLength(alerts.length + 1);
    // A test is not one of the channel's deliveries.
    expect(read(nectar).channel('Release notes bot').deliveryStats).toEqual(failing.deliveryStats);
  });
});

describe('email deliveries', () => {
  test('an invitation shows whether its email arrived', () => {
    const result = createNectar({ now }).query(Emails, { period });

    expect(result.errors).toBeUndefined();
    const organization = (result.data as any).organization;
    expect(organization.viewerEmailDeliveryVisibility.isLimited).toBe(false);
    const invitations = organization.invitations.edges.map((edge: any) => edge.node);
    for (const invitation of invitations) {
      expect(invitation.delivery.timestamp).toBe(invitation.createdAt);
    }
    expect(
      invitations.find((one: any) => one.email === 'devon@acme.example').delivery,
    ).toMatchObject({ ok: false, statusCode: 422, attempt: 1, maxAttempts: 1 });
    expect(organization.emailDeliveryStats).toEqual({
      totalDeliveries: organization.emailDeliveryLog.length,
      totalFailures: 1,
    });
    expect(organization.emailDeliveryHealth.lastFailureAt).toBe('2026-12-16T10:20:00.000Z');
  });
});
