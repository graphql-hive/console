import { parse } from 'graphql';
import { createNectar } from '../nectar';

const now = new Date('2026-12-16T15:20:00Z');
const period = { from: '2026-12-09T15:20:00Z', to: now.toISOString() };
const target = {
  bySelector: { organizationSlug: 'acme', projectSlug: 'storefront-api', targetSlug: 'production' },
};

const Explorer = parse(/* GraphQL */ `
  query Explorer($target: TargetReferenceInput!, $period: DateRangeInput!) {
    target(reference: $target) {
      schemaCoordinateStats(schemaCoordinate: "Product.price", period: $period) {
        totalRequests
      }
      latestSchemaVersion {
        explorer(usage: { period: $period }) {
          type(name: "User") {
            ... on GraphQLObjectType {
              fields {
                name
                usage {
                  total
                }
              }
            }
          }
          product: type(name: "Product") {
            ... on GraphQLObjectType {
              fields {
                name
                usage {
                  total
                }
              }
            }
          }
        }
        unusedSchema(period: { absoluteRange: $period }) {
          types {
            name
            ... on GraphQLObjectType {
              fields {
                name
                usage {
                  isUsed
                }
              }
            }
          }
        }
      }
    }
  }
`);

test('a field is used as much as Insights says, and the unused view lists exactly the rest', () => {
  const { data, errors } = createNectar({ now }).query(
    Explorer as never,
    {
      target,
      period,
    } as never,
  ) as any;
  const { explorer, unusedSchema } = data.target.latestSchemaVersion;
  const totals = (type: any) =>
    Object.fromEntries(type.fields.map((field: any) => [field.name, field.usage.total]));
  const unused = unusedSchema.types.find((type: any) => type.name === 'User');

  expect(errors).toBeUndefined();
  expect(totals(explorer.product).price).toBe(data.target.schemaCoordinateStats.totalRequests);
  expect(unused.fields.map((field: any) => field.name).sort()).toEqual(
    Object.entries(totals(explorer.type))
      .filter(([, total]) => total === 0)
      .map(([name]) => name)
      .sort(),
  );
  expect(unused.fields.length).toBeGreaterThan(0);
  expect(unused.fields.every((field: any) => !field.usage.isUsed)).toBe(true);
});
