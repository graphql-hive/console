import type { FilterChipProps } from '../components/filters/filter-row/filter-row';
import type { SavedFilterEntry } from '../components/filters/saved-filter-list/saved-filter-list';

/** The filters a preview starts with, as the Insights page draws them. */
export const insightsFilters: Omit<FilterChipProps, 'onRemove' | 'panel'>[] = [
  { id: 'client', name: 'Client', icon: 'devices', value: 'admin-app' },
  { id: 'operation', name: 'Operation', icon: 'code', value: '3 operations' },
  { id: 'field', name: 'Field', icon: 'textbox', value: 'User.fullName' },
];

/** Filters that keep their name, one of them excluding. */
export const namedFilters: Omit<FilterChipProps, 'onRemove' | 'panel'>[] = [
  { id: 'status', name: 'Status', operator: 'is not', value: 'Passed' },
  { id: 'author', name: 'Author', value: 'sam.rivera' },
];

export const longFilter: Omit<FilterChipProps, 'onRemove' | 'panel'> = {
  id: 'long',
  name: 'Operation',
  icon: 'code',
  value: 'ProductRecommendationsForTheHomePageHeroCarouselWithFallbacks',
};

const option = (value: string) => ({ value, label: value });

/** The six clients Figma's FilterPanel draws. */
export const clientOptions = [
  'admin-app',
  'web',
  'storefront-web',
  'partner-portal',
  'Hive CLI',
  'graphql-federation-migration',
].map(option);

export const subgraphOptions = [
  { value: '', label: 'All subgraphs' },
  ...['inventory', 'orders', 'payments', 'products', 'reviews', 'users'].map(option),
];

/** Enough operations to need a search, one of them gone from the schema. */
export const operationOptions = [
  'AccountMenu',
  'AddToCart',
  'CartSummary',
  'CheckoutSubmit',
  'InventoryLevels',
  'MemberList',
  'OrderHistory',
  'ProductPage',
  'ProductRecommendationsForTheHomePageHeroCarouselWithFallbacks',
  'ReviewList',
  'SearchSuggestions',
  'ShippingEstimate',
  'WishlistItems',
  'updateCart',
  'updateProfile',
  'updateShippingAddress',
]
  .map(option)
  .map(entry => (entry.value === 'updateProfile' ? { ...entry, struck: true } : entry));

export const traceIds = [
  '3f9c2a71d04e8b6655c1a0b37e92f41d',
  'a817e0d2b94c4f13aa0276c5d8e1b309',
  '5bd2096f17e34c8890ee41a7c20fd65b',
];

type Saved = Pick<SavedFilterEntry, 'id' | 'name'>;

/** The saved filters Figma's SavedFilterList draws. */
export const mySavedFilters: Saved[] = [
  { id: 'mobile', name: 'Mobile, last 7 days' },
  { id: 'checkout', name: 'Checkout operations' },
  { id: 'admin-errors', name: 'Admin app errors' },
];

export const sharedSavedFilters: Saved[] = [
  { id: 'slow', name: 'Slow operations, last 24 hours' },
  { id: 'deprecated', name: 'Deprecated fields still in use by the mobile clients' },
];

export const visibilityOptions = [
  { value: 'private', label: 'Only me' },
  { value: 'shared', label: 'Shared' },
];
