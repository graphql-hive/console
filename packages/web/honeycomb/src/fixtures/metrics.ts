import { requestsHourly } from './charts';

// One value per 6 hours, so a small trend line stays readable.
const every = (values: readonly number[], count: number): number[] =>
  values.filter((_, index) => index % count === 0);

/** A week of requests, 28 points. */
export const trendUp = every(requestsHourly.requests, 6).map((value, index) => value + index * 900);

/** The same week falling away. */
export const trendDown = [...trendUp].reverse();

/** A week with no traffic. */
export const trendNone: number[] = [];

/** A week of the same number every time. */
export const trendSteady = Array.from({ length: 28 }, () => 1200);

export const latencyBySubgraph = [
  { label: 'products', value: '212 ms', share: 212 },
  { label: 'reviews', value: '148 ms', share: 148 },
  { label: 'inventory', value: '96 ms', share: 96 },
  { label: 'accounts', value: '41 ms', share: 41 },
];

export const requestsByClient = [
  { label: 'web-storefront', value: '18.4M', share: 18.4 },
  { label: 'ios-app', value: '12.1M', share: 12.1 },
  { label: 'android-app-with-a-very-long-client-name-for-truncation', value: '9.7M', share: 9.7 },
  { label: 'partner-api', value: '4.2M', share: 4.2 },
  { label: 'internal-tools', value: '2.6M', share: 2.6 },
  { label: 'unknown', value: '1.2M', share: 1.2, muted: true },
  { label: 'a-seventh-client', value: '0.4M', share: 0.4 },
];
