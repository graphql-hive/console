export type OperationRow = {
  hash: string;
  name: string;
  kind: 'query' | 'mutation' | 'subscription';
  requests: number;
  p95: number;
  failureRate: number;
  status: 'healthy' | 'slow' | 'failing' | 'unused';
};

const names = [
  'AccountMenu',
  'ProductPage',
  'CartSummary',
  'CheckoutSubmit',
  'SearchSuggestions',
  'OrderHistory',
  'InventoryLevels',
  'ReviewList',
  'AddToCart',
  'WishlistItems',
  'ShippingEstimate',
  'ProductRecommendationsForTheHomePageHeroCarouselWithFallbacks',
];

// A small seeded generator, so every load draws the same rows.
const seeded = (seed: number) => () => {
  seed = (seed * 1_664_525 + 1_013_904_223) % 4_294_967_296;
  return seed / 4_294_967_296;
};

const kinds = ['query', 'query', 'query', 'mutation', 'subscription'] as const;

export const makeOperations = (count: number): OperationRow[] => {
  const random = seeded(7);
  return Array.from({ length: count }, (_, index) => {
    const requests = index % 11 === 10 ? 0 : Math.round(random() ** 3 * 900_000);
    const p95 = Math.round(20 + random() ** 2 * 900);
    const failureRate = random() < 0.15 ? Math.round(random() * 80) / 10 : 0;
    return {
      hash: Math.floor(random() * 65_536)
        .toString(16)
        .padStart(4, '0'),
      name: names[index % names.length]! + (index < names.length ? '' : `_${index}`),
      kind: kinds[index % kinds.length]!,
      requests,
      p95,
      failureRate,
      status:
        requests === 0 ? 'unused' : failureRate > 2 ? 'failing' : p95 > 600 ? 'slow' : 'healthy',
    };
  });
};

export const operations = makeOperations(12);

export const manyOperations = makeOperations(5000);

export const formatCount = (value: number): string =>
  value >= 1_000_000
    ? `${(value / 1_000_000).toFixed(1)}M`
    : value >= 1000
      ? `${(value / 1000).toFixed(1)}K`
      : String(value);

export const clientVersions = [
  { label: 'Hive CLI', detail: '4.2.0', value: '41%', share: 0.41 },
  {
    label: 'Apollo Client',
    detail: '3.11.8',
    value: '27%',
    share: 0.27,
    sub: '3.10.4 · 3 older versions',
  },
  { label: 'urql', detail: '4.1.0', value: '18%', share: 0.18 },
  {
    label: 'A client with a very long name that has to truncate',
    detail: '0.44.2',
    value: '9%',
    share: 0.09,
  },
  { label: 'Relay', value: '5%', share: 0.05 },
  { label: 'unknown', value: '0%', share: 0, muted: true },
];
