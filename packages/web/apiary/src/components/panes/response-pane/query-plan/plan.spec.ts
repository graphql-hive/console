import { describe, expect, it } from 'vitest';
import { fetchMatches, planFetches, planItem, planOf } from './plan';

const plan = {
  kind: 'QueryPlan',
  node: {
    kind: 'Sequence',
    nodes: [
      { kind: 'Fetch', serviceName: 'carts', operation: '{ cart { id } }', operationKind: 'query' },
      {
        kind: 'Parallel',
        nodes: [
          {
            kind: 'Flatten',
            path: [{ Field: 'cart' }, { Field: 'items' }, '@', { Field: 'product' }],
            node: {
              kind: 'Fetch',
              serviceName: 'reviews',
              operation: 'query($representations: [_Any!]!) { _entities { __typename } }',
              variableUsages: ['reviews'],
              requires: [
                {
                  kind: 'InlineFragment',
                  typeCondition: 'Product',
                  selections: [
                    { kind: 'Field', name: '__typename' },
                    { kind: 'Field', name: 'upc' },
                  ],
                },
              ],
            },
          },
          {
            kind: 'Condition',
            condition: 'withStock',
            ifClause: { kind: 'Fetch', serviceName: 'inventory', operation: '{ a }' },
          },
        ],
      },
    ],
  },
};

describe('query plan', () => {
  it('reads the plan from extensions and lists its fetches with where they land', () => {
    const item = planItem(planOf({ data: {}, extensions: { queryPlan: plan } })!);
    const fetches = planFetches(item);

    expect(fetches.map(fetch => [fetch.service, fetch.paths])).toEqual([
      ['carts', []],
      ['reviews', ['cart.items.@.product']],
      ['inventory', []],
    ]);
    expect(fetches[1]).toMatchObject({
      requires: '... on Product { __typename upc }',
      variables: ['reviews'],
    });
    expect(new Set(fetches.map(fetch => fetch.id)).size).toBe(3);
    expect(fetchMatches(fetches[1]!, 'product')).toBe(true);
    expect(fetchMatches(fetches[0]!, 'product')).toBe(false);
    expect(planOf({ data: {} })).toBeUndefined();
  });
});
