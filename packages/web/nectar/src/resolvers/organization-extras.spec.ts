import { parse } from 'graphql';
import { createNectar } from '../nectar';

const now = new Date('2026-12-16T15:20:00Z');
const acme = { organizationSlug: 'acme' };

test('a project cannot change the policy once its organization stops overrides', () => {
  const nectar = createNectar({ now });
  const organization = parse(/* GraphQL */ `
    mutation ($rules: [SchemaPolicyRuleInstanceInput!]!, $allowOverrides: Boolean!) {
      updateSchemaPolicyForOrganization(
        selector: { organizationSlug: "acme" }
        policy: { rules: $rules }
        allowOverrides: $allowOverrides
      ) {
        ok {
          updatedPolicy {
            rules {
              rule {
                id
                recommended
              }
              severity
            }
          }
        }
        error {
          message
          ... on UpdateSchemaPolicyResultError {
            code
          }
        }
      }
    }
  `);
  const project = parse(/* GraphQL */ `
    mutation {
      updateSchemaPolicyForProject(
        selector: { organizationSlug: "acme", projectSlug: "storefront-api" }
        policy: { rules: [{ ruleId: "no-root-type", severity: ERROR }] }
      ) {
        error {
          message
        }
      }
    }
  `);
  type Updated = {
    updateSchemaPolicyForOrganization: {
      ok: { updatedPolicy: { rules: unknown[] } } | null;
      error: { message: string; code: string | null } | null;
    };
  };

  expect(
    nectar.mutate<Updated>(organization, {
      rules: [{ ruleId: 'no-such-rule', severity: 'ERROR' }],
      allowOverrides: true,
    }).data?.updateSchemaPolicyForOrganization.error,
  ).toEqual({ message: 'Unrecognized key: "no-such-rule"', code: 'VALIDATION_ERROR' });

  expect(
    nectar.mutate<Updated>(organization, {
      rules: [{ ruleId: 'description-style', severity: 'WARNING' }],
      allowOverrides: false,
    }).data?.updateSchemaPolicyForOrganization.ok?.updatedPolicy.rules,
  ).toEqual([{ rule: { id: 'description-style', recommended: true }, severity: 'WARNING' }]);

  expect(
    nectar.mutate<{ updateSchemaPolicyForProject: { error: { message: string } | null } }>(project)
      .data?.updateSchemaPolicyForProject.error?.message,
  ).toBe('Organization policy does not allow overrides for schema policy at the project level.');
});

test('moving to Hobby takes the subscription away and counts usage against the new limit', () => {
  const nectar = createNectar({ now });
  const Billing = parse(/* GraphQL */ `
    query {
      organization(reference: { bySelector: { organizationSlug: "acme" } }) {
        plan
        monthlyOperationsLimit
        usageRetentionInDays
        isMonthlyOperationsLimitExceeded
        billingConfiguration {
          hasActiveSubscription
          invoices {
            amount
            date
            periodStart
            status
          }
          upcomingInvoice {
            amount
            date
          }
        }
      }
    }
  `);
  const downgrade = parse(/* GraphQL */ `
    mutation ($organization: OrganizationSelectorInput!) {
      downgradeToHobby(input: { organization: $organization }) {
        newPlan
      }
    }
  `);
  type Answer = {
    organization: {
      plan: string;
      monthlyOperationsLimit: number;
      usageRetentionInDays: number;
      isMonthlyOperationsLimitExceeded: boolean;
      billingConfiguration: {
        hasActiveSubscription: boolean;
        invoices: { amount: number; date: string; periodStart: string; status: string }[] | null;
        upcomingInvoice: { amount: number; date: string } | null;
      };
    };
  };

  const before = nectar.query<Answer>(Billing).data!.organization;
  expect(before.isMonthlyOperationsLimitExceeded).toBe(false);
  // 50M operations: the base price and ten dollars a million.
  expect(before.billingConfiguration.invoices?.[0]).toEqual({
    amount: 510,
    date: '2026-12-01T00:00:00.000Z',
    periodStart: '2026-11-01T00:00:00.000Z',
    status: 'PAID',
  });
  expect(before.billingConfiguration.upcomingInvoice).toEqual({
    amount: 510,
    date: '2027-01-01T00:00:00.000Z',
  });

  expect(nectar.mutate(downgrade, { organization: acme }).errors).toBeUndefined();
  expect(nectar.mutate(downgrade, { organization: acme }).errors?.[0]?.message).toBe(
    'Unable to downgrade from Pro from your current plan',
  );

  expect(nectar.query<Answer>(Billing).data!.organization).toEqual({
    plan: 'HOBBY',
    monthlyOperationsLimit: 1_000_000,
    usageRetentionInDays: 7,
    isMonthlyOperationsLimitExceeded: true,
    billingConfiguration: { hasActiveSubscription: false, invoices: null, upcomingInvoice: null },
  });
});

test('a reply brings its ticket to the top of the list', () => {
  const nectar = createNectar({ now });
  const Tickets = parse(/* GraphQL */ `
    query {
      organization(reference: { bySelector: { organizationSlug: "acme" } }) {
        supportTickets {
          edges {
            node {
              id
              status
              updatedAt
              comments {
                edges {
                  node {
                    body
                    fromSupport
                  }
                }
              }
            }
          }
        }
      }
    }
  `);
  const reply = parse(/* GraphQL */ `
    mutation {
      supportTicketReply(
        input: { organizationSlug: "acme", ticketId: "4601", body: "Thanks, that answers it." }
      ) {
        ok {
          supportTicketId
        }
      }
    }
  `);
  type Answer = {
    organization: {
      supportTickets: {
        edges: {
          node: {
            id: string;
            updatedAt: string;
            comments: { edges: { node: { body: string; fromSupport: boolean } }[] };
          };
        }[];
      };
    };
  };
  const tickets = () =>
    nectar.query<Answer>(Tickets).data!.organization.supportTickets.edges.map(edge => edge.node);

  expect(tickets().map(ticket => ticket.id)).toEqual([
    '4821',
    '4807',
    '4790',
    '4712',
    '4655',
    '4601',
  ]);
  expect(nectar.mutate(reply).errors).toBeUndefined();

  const first = tickets()[0]!;
  expect(first.id).toBe('4601');
  expect(first.updatedAt).toBe(now.toISOString());
  expect(first.comments.edges.map(edge => edge.node.fromSupport)).toEqual([false, true, false]);
});
