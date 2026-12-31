const field = (...names: string[]) => names.map(name => (name === '@' ? '@' : { Field: name }));

const entities = (type: string, selection: string, variables = '') =>
  `query($representations: [_Any!]!${variables}) { _entities(representations: $representations) { ... on ${type} { ${selection} } } }`;

const requires = (type: string, ...names: string[]) => [
  {
    kind: 'InlineFragment',
    typeCondition: type,
    selections: names.map(name => ({ kind: 'Field', name })),
  },
];

const fetch = (serviceName: string, operation: string, more: Record<string, unknown> = {}) => ({
  kind: 'Fetch',
  serviceName,
  operationKind: 'query',
  operation,
  ...more,
});

const flatten = (path: string[], node: unknown) => ({
  kind: 'Flatten',
  path: field(...path),
  node,
});

const product = ['cart', 'items', '@', 'product'];

/** Eight fetches: two in a row, three side by side with two more under them, then one. */
export const cartPlan = {
  kind: 'QueryPlan',
  node: {
    kind: 'Sequence',
    nodes: [
      fetch('carts', '{ cart { id items { product { __typename upc } } } }'),
      flatten(
        product,
        fetch('products', entities('Product', 'name price { amount currency }'), {
          requires: requires('Product', '__typename', 'upc'),
        }),
      ),
      {
        kind: 'Parallel',
        nodes: [
          flatten(
            product,
            fetch('inventory', entities('Product', 'inStock'), {
              requires: requires('Product', '__typename', 'upc'),
            }),
          ),
          {
            kind: 'Sequence',
            nodes: [
              flatten(
                product,
                fetch(
                  'reviews',
                  entities(
                    'Product',
                    'reviews(first: $reviews) { rating body author { __typename id } }',
                    ', $reviews: Int',
                  ),
                  {
                    requires: requires('Product', '__typename', 'upc'),
                    variableUsages: ['reviews'],
                  },
                ),
              ),
              flatten(
                [...product, 'reviews', '@', 'author'],
                fetch('users', entities('User', 'fullName'), {
                  requires: requires('User', '__typename', 'id'),
                }),
              ),
            ],
          },
          {
            kind: 'Sequence',
            nodes: [
              flatten(
                product,
                fetch('pricing', entities('Product', 'discounts { __typename id }'), {
                  requires: requires('Product', '__typename', 'upc'),
                }),
              ),
              flatten(
                [...product, 'discounts', '@'],
                fetch('promotions', entities('Discount', 'label'), {
                  requires: requires('Discount', '__typename', 'id'),
                }),
              ),
            ],
          },
        ],
      },
      flatten(
        ['cart'],
        fetch('shipping', entities('Cart', 'shippingEstimate'), {
          requires: requires('Cart', '__typename', 'id'),
        }),
      ),
    ],
  },
};

/** The node kinds besides Fetch, Sequence and Parallel, one after the other. */
export const otherKindsPlan = {
  kind: 'QueryPlan',
  node: {
    kind: 'Sequence',
    nodes: [
      fetch('products', '{ products { __typename upc } }'),
      {
        kind: 'Condition',
        condition: 'withReviews',
        ifClause: flatten(
          ['products', '@'],
          fetch('reviews', entities('Product', 'reviews { body }')),
        ),
        elseClause: flatten(['products', '@'], fetch('catalog', entities('Product', 'name'))),
      },
      {
        kind: 'Defer',
        primary: { node: fetch('products', '{ products { __typename upc } }') },
        deferred: [
          {
            depends: [],
            label: 'reviews',
            queryPath: ['products'],
            node: flatten(
              ['products', '@'],
              fetch('reviews', entities('Product', 'reviews { body }')),
            ),
          },
          {
            depends: [],
            label: 'stock',
            queryPath: ['products'],
            node: flatten(['products', '@'], fetch('inventory', entities('Product', 'inStock'))),
          },
        ],
      },
      {
        kind: 'Subscription',
        primary: fetch('orders', 'subscription { orderUpdated { id } }', {
          operationKind: 'subscription',
        }),
      },
      {
        kind: 'BatchFetch',
        serviceName: 'inventory',
        operationKind: 'query',
        operation: entities('Product', 'inStock'),
        entityBatch: {
          aliases: [
            {
              alias: 'a',
              representationsVariableName: 'representations',
              paths: [field(...product), field('cart', 'saved', '@', 'product')],
              requires: requires('Product', '__typename', 'upc'),
            },
          ],
        },
      },
    ],
  },
};
