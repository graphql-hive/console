import type { VersionEntry } from '../components/blocks/version-list/version-list';

/** The latest schema versions of `storefront-api / production`, newest first. */
export const versionRows: VersionEntry[] = [
  {
    version: '8f3a2c1',
    summary: '+3 fields on User, 1 description changed',
    meta: 'Today 14:02 · users subgraph · Laura',
    status: { tone: 'success', label: 'Safe' },
    live: 'Live',
    href: '#/acme/storefront-api/production/history/8f3a2c1',
  },
  {
    version: 'c40de71',
    summary: 'Product.price is now nullable',
    meta: 'Today 09:15 · products subgraph · Kamil',
    status: { tone: 'warning', label: 'Dangerous' },
    href: '#/acme/storefront-api/production/history/c40de71',
  },
  {
    version: '5b1f8aa',
    summary: 'Removed Review.legacyScore (unused for 60 days)',
    meta: 'Thu 16:40 · reviews subgraph · Mira',
    status: { tone: 'success', label: 'Safe' },
    href: '#/acme/storefront-api/production/history/5b1f8aa',
  },
];

/** Versions that stretch a row: long text, missing parts, one that is not a link. */
export const versionRowsEdge: VersionEntry[] = [
  {
    version: '8f3a2c1',
    summary:
      'Removed Checkout.legacyPromotionCodeRedemptionHistory, +12 fields on Order, 4 descriptions changed',
    meta: 'Today 14:02 · a-subgraph-with-a-long-name-for-the-checkout-team · A person with a long name',
    status: { tone: 'danger', label: 'Breaking, approved' },
    live: 'Live',
    href: '#/acme/storefront-api/production/history/long',
  },
  { version: 'c40de71', summary: 'Product.price is now nullable' },
  {
    version: '5b1f8aa',
    summary: 'First version',
    meta: 'Thu 16:40 · Mira',
    status: { tone: 'neutral', label: 'No verdict' },
  },
];
