import type { CheckEntry } from '../components/blocks/checks-list/checks-list';
import type { CheckGraph } from '../components/navigation/check-graph-menu/check-graph-menu';

/** The latest schema checks on `storefront-api / staging`. */
export const checkRows: CheckEntry[] = [
  {
    title: 'Remove User.legacyId',
    meta: 'pr/1482 · 18 min ago',
    status: { tone: 'danger', label: 'Failed' },
    href: '#/acme/storefront-api/staging/checks/1482',
  },
  {
    title: 'Add Product.reviews',
    meta: 'pr/1479 · yesterday',
    status: { tone: 'success', label: 'Passed' },
    href: '#/acme/storefront-api/staging/checks/1479',
  },
  {
    title: 'Deprecate Query.search',
    meta: 'pr/1471 · 3 days ago',
    status: { tone: 'warning', label: 'Passed with warnings' },
    href: '#/acme/storefront-api/staging/checks/1471',
  },
];

/** Checks that stretch a row: long text, a missing line, one that is not a link. */
export const checkRowsEdge: CheckEntry[] = [
  {
    title:
      'Remove Checkout.legacyPromotionCodeRedemptionHistory and its resolvers from every subgraph',
    meta: 'feature/checkout-promotions-cleanup-after-the-spring-campaign · 18 min ago',
    status: { tone: 'warning', label: 'Passed with warnings' },
    href: '#/acme/storefront-api/staging/checks/long',
  },
  { title: 'Add Product.reviews', status: { tone: 'success', label: 'Passed' } },
  {
    title: 'Deprecate Query.search',
    meta: 'pr/1471 · 3 days ago',
    status: { tone: 'neutral', label: 'Running' },
    href: '#/acme/storefront-api/staging/checks/1471',
  },
];

const failed = { tone: 'danger', label: 'Failed' } as const;
const passed = { tone: 'success', label: 'Passed' } as const;

/** The graphs of one check, for the graph picker. */
export const checkDefaultGraph: CheckGraph = {
  id: 'default',
  name: 'Default graph',
  reason: '2 unapproved breaking changes',
  result: failed,
};

/** In the order the target lists them: the picker moves the failed one first. */
export const checkContracts: CheckGraph[] = [
  { id: 'partner', name: 'partner', reason: '3 safe changes', result: passed },
  { id: 'public-api', name: 'public-api', reason: '1 unapproved breaking change', result: failed },
  { id: 'internal', name: 'internal', reason: 'No changes', result: passed },
];
