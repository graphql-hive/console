import { parseQueryPlan } from './parse';
import { renderFetchPlan } from './render-fetch-plan';

const PLAN = {
  kind: 'QueryPlan',
  node: { kind: 'Fetch', serviceName: 'accounts', operation: '{ me { id } }' },
};

// Hive Router's plan for `query ($first: Int = 2) { topProducts(first: $first) { upc inStock } }`
const FETCH_PLAN = {
  kind: 'FetchPlan',
  version: 1,
  variables: [{ name: 'first', type: 'Int', default: '2' }],
  fetches: [
    {
      id: 0,
      kind: 'Root',
      subgraph: 'products',
      operationKind: 'query',
      after: [],
      variables: ['first'],
      operation: 'query($first:Int = 2){topProducts(first:$first){upc __typename}}',
    },
    {
      id: 1,
      kind: 'Entities',
      subgraph: 'inventory',
      after: [0],
      defer: 0,
      calls: [
        {
          merge: ['topProducts.@'],
          representations: '{...on Product{__typename upc}}',
          selection: '{...on Product{inStock}}',
        },
      ],
      variables: [],
      operation:
        'query($representations:[_Any!]!){_entities(representations:$representations){...on Product{inStock}}}',
    },
  ],
  defers: [
    {
      id: 0,
      label: 'stock',
      path: 'topProducts.@',
      selection: '{ inStock }',
      fetches: [1],
    },
  ],
};

describe('parseQueryPlan', () => {
  it("reads Hive Router's fetch plan", () => {
    expect(
      parseQueryPlan(JSON.stringify({ data: {}, extensions: { queryPlan: FETCH_PLAN } })),
    ).toEqual(FETCH_PLAN);
  });

  it('reads a plan out of extensions', () => {
    expect(parseQueryPlan(JSON.stringify({ data: {}, extensions: { queryPlan: PLAN } }))).toEqual(
      PLAN,
    );
  });

  it('returns null instead of throwing on a body that is not JSON', () => {
    // History holds whatever the server sent, and this runs during render.
    expect(() => parseQueryPlan('<html>502 Bad Gateway</html>')).not.toThrow();
    expect(parseQueryPlan('<html>502 Bad Gateway</html>')).toBeNull();
  });

  it('returns null when there is no plan to show', () => {
    expect(parseQueryPlan(undefined)).toBeNull();
    expect(parseQueryPlan('')).toBeNull();
    expect(parseQueryPlan(JSON.stringify({ data: {} }))).toBeNull();
    expect(parseQueryPlan(JSON.stringify({ data: {}, extensions: {} }))).toBeNull();
  });

  it('rejects an extensions.queryPlan that is not a query plan', () => {
    expect(parseQueryPlan(JSON.stringify({ extensions: { queryPlan: {} } }))).toBeNull();
    expect(
      parseQueryPlan(JSON.stringify({ extensions: { queryPlan: { kind: 'Something' } } })),
    ).toBeNull();
  });
});

describe('renderFetchPlan', () => {
  it('writes each fetch and deferred part', () => {
    const plan = parseQueryPlan(JSON.stringify({ extensions: { queryPlan: FETCH_PLAN } }));
    expect(plan?.kind).toBe('FetchPlan');
    if (plan?.kind !== 'FetchPlan') return;
    expect(renderFetchPlan(plan)).toMatchInlineSnapshot(`
      FetchPlan {
        variables {
          $first: Int = 2
        }
        Root(id: 0, service: "products") {
          query ($first: Int = 2) {
            topProducts(first: $first) {
              upc
              __typename
            }
          }
        }
        Entities(id: 1, service: "inventory", after: [0], defer: 0) {
          merge: topProducts.@
          {
            ... on Product {
              __typename
              upc
            }
          }
          =>
          {
            ... on Product {
              inStock
            }
          }
        }
        Defer(id: 0, label: "stock") {
          path: topProducts.@
          fetches: [1]
          {
            inStock
          }
        }
      }
    `);
  });
});
