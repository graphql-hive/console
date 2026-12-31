import { parse } from 'graphql';
import { createNectar } from '../nectar';

const now = new Date('2026-12-16T15:20:00Z');
const target = {
  bySelector: { organizationSlug: 'acme', projectSlug: 'storefront-api', targetSlug: 'production' },
};
const project = { bySelector: { organizationSlug: 'acme', projectSlug: 'storefront-api' } };

const Alerts = parse(/* GraphQL */ `
  query Alerts($target: TargetReferenceInput!) {
    target(reference: $target) {
      savedFilters {
        edges {
          node {
            id
            name
            usedByAlertRulesCount
          }
        }
      }
      metricAlertRules {
        id
        name
        savedFilter {
          id
        }
        incidents {
          edges {
            node {
              startedAt
              resolvedAt
              currentValue
              thresholdValue
            }
          }
        }
      }
    }
  }
`);
const DeleteFilter = parse(/* GraphQL */ `
  mutation DeleteFilter($input: DeleteSavedFilterInput!) {
    deleteSavedFilter(input: $input) {
      ok {
        deletedId
      }
      error {
        message
      }
    }
  }
`);
const DeleteRules = parse(/* GraphQL */ `
  mutation DeleteRules($input: DeleteMetricAlertRulesInput!) {
    deleteMetricAlertRules(input: $input) {
      ok {
        deletedMetricAlertRuleIds
      }
    }
  }
`);

const read = (nectar: ReturnType<typeof createNectar>) => {
  const { data, errors } = nectar.query(Alerts as never, { target } as never) as any;
  expect(errors).toBeUndefined();
  return {
    filters: data.target.savedFilters.edges.map((edge: any) => edge.node),
    rules: data.target.metricAlertRules,
  };
};

test('a saved filter an alert rule uses cannot be deleted until the rule is gone', () => {
  const nectar = createNectar({ now });
  const { filters, rules } = read(nectar);
  const filter = filters.find((one: any) => one.name === 'Checkout flow');
  const using = rules.filter((rule: any) => rule.savedFilter?.id === filter.id);
  const remove = () =>
    (nectar.mutate(DeleteFilter as never, { input: { id: filter.id, target } } as never) as any)
      .data.deleteSavedFilter;

  expect(filter.usedByAlertRulesCount).toBe(1);
  expect(remove()).toEqual({
    ok: null,
    error: { message: 'This filter is used by 1 alert rule. Detach it from those alerts first.' },
  });

  nectar.mutate(
    DeleteRules as never,
    {
      input: { project, ruleIds: using.map((rule: any) => rule.id) },
    } as never,
  );

  expect(remove()).toEqual({ ok: { deletedId: filter.id }, error: null });
  expect(read(nectar).filters.map((one: any) => one.name)).not.toContain('Checkout flow');
});

test('the bad afternoon two days ago is one resolved incident of the error rate rule', () => {
  const rule = read(createNectar({ now })).rules.find((one: any) => one.name === 'Error rate');
  const incidents = rule.incidents.edges.map((edge: any) => edge.node);

  // The world's incident runs from 13:00 for three hours, and the rule looks back 30 minutes.
  expect(incidents).toHaveLength(1);
  expect(incidents[0].startedAt > '2026-12-14T13:00').toBe(true);
  expect(incidents[0].startedAt < '2026-12-14T13:30').toBe(true);
  expect(incidents[0].resolvedAt > '2026-12-14T16:00').toBe(true);
  expect(incidents[0].resolvedAt < '2026-12-14T17:00').toBe(true);
  expect(incidents[0].currentValue).toBeGreaterThan(incidents[0].thresholdValue);
});
