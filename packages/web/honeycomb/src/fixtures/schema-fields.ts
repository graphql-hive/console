import type { CountSummaryProps } from '../components/blocks/count-summary/count-summary';
import type { SubgraphEntry } from '../components/blocks/subgraph-list/subgraph-list';

type Summary = Pick<CountSummaryProps, 'count' | 'examples' | 'more'> & { sentence: string };

/** Figma's Content / Unused fields, as its summary layouts word it for each kind. */
export const fieldSummaries: Record<'unused' | 'deprecated', Summary> = {
  unused: {
    count: '18',
    sentence:
      'fields haven’t been queried by any client in 30 days. Removing them won’t break anything Hive has seen, and schema checks will confirm it before you merge.',
    examples: ['User.legacyId', 'Order.legacyTotal', 'Query.searchV1'],
    more: '+15 more',
  },
  deprecated: {
    count: '7',
    sentence:
      'deprecated fields, and 4 of them still get traffic. Tell the clients that call them before you remove anything.',
    examples: ['User.fullName', 'Organization.plan', 'Review.stars'],
    more: '+4 more',
  },
};

/** A summary that stretches: a long count and long field names. */
export const fieldSummaryEdge: Summary = {
  count: '1,204',
  sentence: 'fields haven’t been queried by any client in 30 days.',
  examples: [
    'CheckoutPromotionCodeRedemptionHistory.legacyPromotionCodeRedemptionIdentifier',
    'Order.legacyTotal',
  ],
  more: '+1,202 more',
};

const subgraph = (name: string, meta: string): SubgraphEntry => ({
  name,
  meta,
  href: `#/acme/storefront-api/production/schema/subgraphs/${name}`,
});

/** The subgraphs of `storefront-api / production`, most recently published first. */
export const subgraphRows: SubgraphEntry[] = [
  subgraph('products', 'published 2 h ago'),
  subgraph('users', 'published Today 14:02'),
  subgraph('reviews', 'published 3 days ago'),
  subgraph('inventory', 'published 5 days ago'),
  subgraph('shipping', 'published 2 weeks ago'),
];

/** Subgraphs that stretch a row: a long name, a missing time, one that is not a link. */
export const subgraphRowsEdge: SubgraphEntry[] = [
  subgraph('checkout-promotions-and-loyalty-points-redemption-service', 'published 2 h ago'),
  { name: 'users', href: '#/acme/storefront-api/production/schema/subgraphs/users' },
  { name: 'reviews', meta: 'published 3 days ago' },
];
