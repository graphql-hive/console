import { parse } from 'graphql';
import { createNectar } from '../nectar';

const now = new Date('2026-12-16T15:20:00Z');
const acme = { bySelector: { organizationSlug: 'acme' } };

const Feed = parse(/* GraphQL */ `
  query Feed($organization: OrganizationReferenceInput!, $filter: ActivityFilterInput) {
    organization(reference: $organization) {
      viewerUnseenActivityCount
      attention {
        type
        severity
        subject
        target {
          slug
        }
      }
      activity(first: 200, filter: $filter) {
        edges {
          node {
            type
            kind
            at
            count
            subject
            needsAttention
            seen
            actors {
              name
            }
            project {
              slug
            }
          }
        }
      }
    }
  }
`);
const AuditLog = parse(/* GraphQL */ `
  query AuditLog($organization: OrganizationReferenceInput!, $filter: AuditLogListFilterInput) {
    organization(reference: $organization) {
      auditLog(first: 500, filter: $filter) {
        edges {
          node {
            eventType
            eventTime
            userEmail
            ipAddress
            metadata
          }
        }
      }
    }
  }
`);
const Preferences = parse(/* GraphQL */ `
  mutation Preferences($input: UpdateViewerPreferencesInput!) {
    updateViewerPreferences(input: $input) {
      ok {
        preferences {
          bellOnlyForAttention
          activityKinds
        }
      }
    }
  }
`);
const Seen = parse(/* GraphQL */ `
  mutation Seen($input: MarkActivitySeenInput!) {
    markActivitySeen(input: $input) {
      ok {
        organization {
          viewerUnseenActivityCount
        }
      }
    }
  }
`);

const feedOf = (nectar: ReturnType<typeof createNectar>, filter?: unknown) => {
  const result = nectar.query(Feed, { organization: acme, filter });
  expect(result.errors).toBeUndefined();
  const organization = (result.data as any).organization;
  return {
    organization,
    entries: organization.activity.edges.map((edge: any) => edge.node) as any[],
  };
};

test('the feed is newest first, tells of every kind, and marks what the viewer has not seen', () => {
  const nectar = createNectar({ now });
  const { organization, entries } = feedOf(nectar);

  const times = entries.map(entry => entry.at);
  expect(times).toEqual([...times].sort().reverse());
  expect(new Set(entries.map(entry => entry.kind))).toEqual(
    new Set(['SCHEMA', 'ALERTS', 'ORGANIZATION']),
  );
  // The bell counts only what needs attention until the viewer asks for everything.
  const unseen = entries.filter(entry => !entry.seen);
  expect(organization.viewerUnseenActivityCount).toBe(
    unseen.filter(entry => entry.needsAttention).length,
  );
  nectar.mutate(Preferences, { input: { bellOnlyForAttention: false } });
  expect(feedOf(nectar).organization.viewerUnseenActivityCount).toBe(unseen.length);

  nectar.mutate(Preferences, { input: { activityKinds: ['ALERTS'] } });
  const narrowed = feedOf(nectar).entries;
  expect(narrowed.length).toBeLessThan(entries.length);
  expect(narrowed.every(entry => entry.kind === 'ALERTS' || entry.needsAttention)).toBe(true);
  nectar.mutate(Preferences, { input: { activityKinds: ['SCHEMA', 'ALERTS', 'ORGANIZATION'] } });

  const marked = nectar.mutate(Seen, { input: { organization: acme } });
  expect((marked.data as any).markActivitySeen.ok.organization.viewerUnseenActivityCount).toBe(0);
});

test('what needs attention in the feed is what the attention list holds', () => {
  const nectar = createNectar({ now });
  const { organization, entries } = feedOf(nectar, { needsAttention: true });

  expect(entries.length).toBeGreaterThan(0);
  expect(entries.every(entry => entry.needsAttention)).toBe(true);
  const fromFeed = organization.attention.filter((item: any) =>
    ['ALERT_FIRING', 'SCHEMA_CHECK_FAILING', 'SCHEMA_NOT_COMPOSING'].includes(item.type),
  );
  expect(fromFeed).toHaveLength(entries.length);
  // The channel that answers 503 and the token that runs out this week are not in the feed.
  expect(organization.attention.map((item: any) => item.type)).toEqual(
    expect.arrayContaining(['CHANNEL_FAILING', 'ACCESS_TOKEN_EXPIRING']),
  );
  const severities = organization.attention.map((item: any) => item.severity);
  expect(severities).toEqual(
    [...severities].sort(
      (a, b) => ['DANGER', 'WARNING', 'INFO'].indexOf(a) - ['DANGER', 'WARNING', 'INFO'].indexOf(b),
    ),
  );
});

test('a member sees the feed of their own projects only', () => {
  const kai = feedOf(createNectar({ now, viewer: 'kai' }));
  const projects = new Set(kai.entries.map(entry => entry.project?.slug).filter(Boolean));
  expect([...projects]).toEqual(['storefront-api']);
  expect(kai.entries.some(entry => entry.type === 'MEMBER_JOINED')).toBe(false);
});

test('the audit log records a change made in the session, and is closed to who may not export it', () => {
  const nectar = createNectar({ now });
  const before = (nectar.query(AuditLog, { organization: acme }).data as any).organization.auditLog
    .edges.length;
  nectar.mutate(
    parse(/* GraphQL */ `
      mutation NewTarget($input: CreateTargetInput!) {
        createTarget(input: $input) {
          ok {
            createdTarget {
              slug
            }
          }
        }
      }
    `),
    {
      input: {
        project: { bySelector: { organizationSlug: 'acme', projectSlug: 'inventory' } },
        slug: 'canary',
      },
    },
  );
  const after = (
    nectar.query(AuditLog, { organization: acme, filter: { eventTypes: ['TARGET_CREATED'] } })
      .data as any
  ).organization.auditLog.edges;
  expect(before).toBeGreaterThan(20);
  expect(after[0].node).toMatchObject({
    eventType: 'TARGET_CREATED',
    userEmail: 'sam@example.com',
    metadata: { targetSlug: 'canary' },
  });

  const refused = createNectar({ now, viewer: 'alex' }).query(AuditLog, { organization: acme });
  expect(refused.errors?.[0]?.message).toBe(
    `No access (reason: "Missing permission for performing 'auditLog:export' on resource")`,
  );
});

test('a field of a feature that is off is refused', () => {
  const nectar = createNectar({ now, features: ['auditLog'] });
  expect(nectar.query(AuditLog, { organization: acme }).errors).toBeUndefined();
  const refused = nectar.query(Feed, { organization: acme });
  expect(refused.data).toBeUndefined();
  expect(refused.errors?.map(error => error.message)).toContain(
    'Cannot query field "activity" on type "Organization".',
  );
});

test('what an entry or an item is about is named by its id, to open its page', async () => {
  const nectar = createNectar({ now });
  const { data } = await nectar.request(
    parse(/* GraphQL */ `
      query ($organization: OrganizationReferenceInput!) {
        organization(reference: $organization) {
          attention {
            type
            entityId
            project {
              slug
            }
            target {
              slug
            }
          }
          activity(first: 200) {
            edges {
              node {
                type
                kind
                entityId
              }
            }
          }
        }
      }
    `) as never,
    { organization: acme } as never,
  );
  const { attention, activity } = (data as any).organization;
  const named = (type: string) => attention.find((item: any) => item.type === type);
  for (const { node } of activity.edges) {
    expect(node.entityId === null, node.type).toBe(node.kind === 'ORGANIZATION');
  }
  for (const item of attention) {
    expect(item.entityId === null, item.type).toBe(
      ['USAGE_LIMIT_EXCEEDED', 'USAGE_LIMIT_NEAR', 'MEMBERS_AWAITING_CONFIRMATION'].includes(
        item.type,
      ),
    );
  }

  const check = named('SCHEMA_CHECK_FAILING');
  const alert = named('ALERT_FIRING');
  const found = await nectar.request(
    parse(/* GraphQL */ `
      query (
        $check: TargetSelectorInput!
        $checkId: ID!
        $alert: TargetSelectorInput!
        $ruleId: ID!
      ) {
        checked: target(reference: { bySelector: $check }) {
          schemaCheck(id: $checkId) {
            __typename
          }
        }
        alerting: target(reference: { bySelector: $alert }) {
          metricAlertRule(id: $ruleId) {
            id
          }
        }
      }
    `) as never,
    {
      check: {
        organizationSlug: 'acme',
        projectSlug: check.project.slug,
        targetSlug: check.target.slug,
      },
      checkId: check.entityId,
      alert: {
        organizationSlug: 'acme',
        projectSlug: alert.project.slug,
        targetSlug: alert.target.slug,
      },
      ruleId: alert.entityId,
    } as never,
  );
  expect((found.data as any).checked.schemaCheck.__typename).toBe('FailedSchemaCheck');
  expect((found.data as any).alerting.metricAlertRule.id).toBe(alert.entityId);
});
