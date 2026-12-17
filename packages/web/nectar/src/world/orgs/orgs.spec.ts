import { parse } from 'graphql';
import { createNectar } from '../../nectar';

// Mid-month, so the month's usage is well under way.
const now = new Date('2026-12-16T15:20:00Z');
const period = { from: '2026-10-01T00:00:00Z', to: '2026-12-16T15:20:00Z' };

const Places = parse(/* GraphQL */ `
  query Places {
    organizations {
      nodes {
        slug
        plan
        me {
          role {
            name
          }
          isOwner
        }
        isMonthlyOperationsLimitExceeded
        rateLimit {
          retentionInDays
        }
        projects {
          edges {
            node {
              slug
              isNativeFederationEnabled
              targets {
                edges {
                  node {
                    slug
                  }
                }
              }
            }
          }
        }
        members(first: 100) {
          edges {
            node {
              user {
                email
              }
            }
          }
        }
      }
    }
  }
`);
const Emails = parse(/* GraphQL */ `
  query Emails($period: DateRangeInput!) {
    organization(reference: { bySelector: { organizationSlug: "tidewater" } }) {
      emailDeliveryLog(period: $period) {
        event
      }
    }
  }
`);
const Northwind = parse(/* GraphQL */ `
  query Northwind($far: DateRangeInput!) {
    organization(reference: { bySelector: { organizationSlug: "northwind" } }) {
      viewerCanManageOIDCIntegration
      viewerCanSeeMembers
      projectBySlug(projectSlug: "orders") {
        totalRequests(period: $far)
      }
    }
  }
`);

describe('the demo organizations', () => {
  const nectar = createNectar({ now });
  const result = nectar.query(Places);
  const places = Object.fromEntries(
    ((result.data as any)?.organizations.nodes ?? []).map((one: any) => [one.slug, one]),
  );
  const projects = (slug: string) => places[slug].projects.edges.map((edge: any) => edge.node);

  test('are the five the redesign draws, each with the viewer in its role', () => {
    expect(result.errors).toBeUndefined();
    expect(
      Object.values(places).map((one: any) => [
        one.slug,
        one.plan,
        one.me.role.name,
        one.me.isOwner,
      ]),
    ).toEqual([
      ['acme', 'PRO', 'Admin', true],
      ['acme-labs', 'HOBBY', 'Admin', false],
      ['northwind', 'ENTERPRISE', 'Member', false],
      ['tidewater', 'HOBBY', 'Admin', true],
      ['stress-test', 'PRO', 'Admin', true],
    ]);
  });

  test('northwind keeps a year, and shows a member only what a member may see', () => {
    expect(places.northwind.rateLimit.retentionInDays).toBe(365);
    expect(projects('northwind').map((one: any) => one.slug)).toEqual(['orders', 'shipping']);

    const far = { from: '2026-01-10T00:00:00Z', to: '2026-02-10T00:00:00Z' };
    const { data, errors } = nectar.query(Northwind, { far });
    expect(errors).toBeUndefined();
    expect((data as any).organization).toMatchObject({
      viewerCanManageOIDCIntegration: false,
      viewerCanSeeMembers: false,
    });
    expect((data as any).organization.projectBySlug.totalRequests).toBeGreaterThan(1_000_000);
  });

  test('tidewater is past its limit and was told so', () => {
    expect(places.tidewater.isMonthlyOperationsLimitExceeded).toBe(true);
    expect(places.acme.isMonthlyOperationsLimitExceeded).toBe(false);
    expect(places['stress-test'].isMonthlyOperationsLimitExceeded).toBe(false);
    const events = (nectar.query(Emails, { period }).data as any).organization.emailDeliveryLog.map(
      (one: any) => one.event,
    );
    expect(events).toContain('USAGE_RATE_LIMIT_WARNING');
    expect(events).toContain('USAGE_RATE_LIMIT_EXCEEDED');
  });

  test('the stress organization has the long lists and the old composition', () => {
    const all = projects('stress-test');
    expect(all).toHaveLength(48);
    expect(all[0].targets.edges).toHaveLength(21);
    expect(all.find((one: any) => one.slug === 'legacy-federation').isNativeFederationEnabled).toBe(
      false,
    );
    expect(places['stress-test'].members.edges).toHaveLength(49);
  });
});
