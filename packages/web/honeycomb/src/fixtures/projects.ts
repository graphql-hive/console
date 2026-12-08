import type { ProjectEntry } from '../components/blocks/project-list/project-list';
import { trendDown, trendNone, trendSteady, trendUp } from './metrics';

const trendLabel = 'Requests over the last 7 days';

/** The projects of `acme`, as the Projects block lists them. */
export const projectRows: ProjectEntry[] = [
  {
    name: 'storefront-api',
    meta: 'Federation · 14 subgraphs',
    trend: trendUp,
    trendLabel,
    requests: '3.4M',
    status: { tone: 'success', label: 'Checks passing' },
    href: '#/acme/storefront-api',
  },
  {
    name: 'inventory',
    meta: 'Monolith',
    trend: trendDown,
    trendLabel,
    requests: '71.1K',
    status: { tone: 'danger', label: '1 check failing' },
    href: '#/acme/inventory',
  },
  {
    name: 'checkout-gateway',
    meta: 'Federation · 3 subgraphs',
    trend: trendSteady,
    trendLabel,
    requests: '42.9K',
    status: { tone: 'success', label: 'Checks passing' },
    href: '#/acme/checkout-gateway',
  },
  {
    name: 'search',
    meta: 'Schema stitching · 6 services',
    trend: trendNone,
    trendLabel,
    requests: '2.5K',
    status: { tone: 'neutral', label: 'No checks this week' },
    href: '#/acme/search',
  },
];

/** Rows that stretch a list: a long name, a long line under it and missing parts. */
export const projectRowsEdge: ProjectEntry[] = [
  {
    name: 'a-project-with-a-name-long-enough-to-truncate-in-every-size-of-the-block',
    meta: 'Federation · 128 subgraphs across four regions and two contracts',
    trend: trendUp,
    trendLabel,
    requests: '1,204.8M',
    status: { tone: 'warning', label: '12 checks need approval' },
    href: '#/acme/long',
  },
  { name: 'identity', meta: 'Monolith', status: { tone: 'neutral', label: 'No schema yet' } },
  { name: 'warehouse', trend: trendSteady, trendLabel, requests: '0', href: '#/acme/warehouse' },
];
