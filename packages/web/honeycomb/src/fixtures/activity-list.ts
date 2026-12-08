import type { ActivityListEntry } from '../components/blocks/activity-list/activity-list';

const event = (
  icon: ActivityListEntry['icon'],
  title: string,
  meta: string,
  href: string,
): ActivityListEntry => ({ icon, title, meta, href: `#/acme/${href}` });

/** Figma's Content / Activity: the latest events of `acme`, newest first. */
export const activityEvents: ActivityListEntry[] = [
  event(
    'x-circle',
    'users subgraph didn’t compose on staging',
    'storefront-api · Kamil · 14:10',
    'storefront-api/staging/history',
  ),
  event(
    'warning',
    'Schema check found 2 breaking changes',
    'storefront-api / production · Mira · 13:55',
    'storefront-api/production/checks',
  ),
  event(
    'upload-simple',
    '4 versions published to staging',
    'storefront-api · Kamil, Mira · 12:48',
    'storefront-api/staging/history',
  ),
  event(
    'check-circle',
    'Proposal approved: Product.reviews',
    'storefront-api / production · Laura · 10:15',
    'storefront-api/production/proposals',
  ),
  event(
    'check-circle',
    'p95 latency alert recovered',
    'storefront-api / production · Yesterday 17:02',
    'storefront-api/production/alerts',
  ),
];

export const activityEventsEdge: ActivityListEntry[] = [
  event(
    'warning',
    'Schema check found 14 breaking changes across the products, reviews and inventory subgraphs',
    'storefront-api-with-a-long-project-name / production-eu-west · Maximiliana Featherstonehaugh · 13:55',
    'storefront-api/production/checks',
  ),
  { icon: 'upload-simple', title: 'A version was published' },
  ...activityEvents.slice(0, 2),
];
