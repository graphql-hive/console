import { admin, billing, releaseManager, schemaReviewer, viewer } from '../roles';
import type { Duration, Organization, Project, ProjectType, Target, Trend } from '../types';

const published: Record<string, Duration> = {
  production: { hours: 1 },
  staging: { days: 4 },
  development: { hours: 12 },
  preview: { days: 9 },
  'load-test': { days: 14 },
};

const targets = (slugs: readonly string[]): Target[] =>
  slugs.map(slug => ({ slug, published: published[slug] ?? { days: 21 } }));

const environments = ['production', 'staging', 'development'];

const project = (
  slug: string,
  type: ProjectType,
  created: Duration,
  weekly: number,
  trend: Trend,
  publishes: number,
  targetSlugs: readonly string[] = environments,
): Project => ({
  slug,
  type,
  created,
  traffic: weekly > 0 ? { weekly, trend } : undefined,
  publishes,
  targets: targets(targetSlugs),
});

const storefront = project('storefront-api', 'FEDERATION', { weeks: 86 }, 1_200_000, 'up', 18, [
  ...environments,
  'preview',
  'load-test',
]);

/** The full tour: every project type, a long project list, and a target list long enough to scroll. */
export const acme: Organization = {
  slug: 'acme',
  plan: 'PRO',
  roles: [admin, viewer, schemaReviewer, releaseManager, billing],
  members: [
    { person: 'sam', role: 'Admin', owner: true },
    { person: 'nadia', role: 'Admin' },
    { person: 'mira', role: 'Schema reviewer' },
    { person: 'kai', role: 'Schema reviewer' },
    { person: 'lena', role: 'Billing' },
    { person: 'alex', role: 'Viewer' },
    { person: 'tomas', role: 'Viewer' },
    { person: 'kim', role: 'Viewer' },
  ],
  projects: [
    {
      ...storefront,
      targets: storefront.targets.map(target =>
        target.slug === 'production'
          ? { ...target, contracts: ['public-api', 'partner-api'] }
          : target,
      ),
    },
    project('checkout-gateway', 'FEDERATION', { weeks: 112 }, 3_400_000, 'up', 41),
    project('checkout', 'SINGLE', { weeks: 104 }, 884_000, 'steady', 6),
    { slug: 'identity', type: 'SINGLE', created: { days: 3 }, targets: [] },
    project('catalog', 'STITCHING', { weeks: 71 }, 240_000, 'down', 3, ['production', 'staging']),
    project('mobile-gateway', 'FEDERATION', { weeks: 64 }, 96_300, 'up', 27, [
      ...environments,
      'preview',
      'qa',
      'canary',
      'eu-west',
      'us-east',
      'load-test',
    ]),
    project('payments', 'SINGLE', { weeks: 58 }, 71_100, 'steady', 2),
    project('search', 'STITCHING', { weeks: 49 }, 42_900, 'up', 4),
    project('partner-api', 'FEDERATION', { weeks: 40 }, 18_400, 'down', 1),
    project('notifications', 'SINGLE', { weeks: 37 }, 9_200, 'steady', 1, [
      'production',
      'staging',
    ]),
    project('inventory', 'SINGLE', { weeks: 33 }, 5_100, 'steady', 0),
    project('billing', 'SINGLE', { weeks: 30 }, 2_500, 'down', 1, ['production', 'staging']),
    project('loyalty', 'SINGLE', { weeks: 22 }, 1_900, 'up', 2, ['production']),
    project('reviews', 'FEDERATION', { weeks: 19 }, 1_100, 'steady', 3, ['production', 'staging']),
    project('shipping', 'SINGLE', { weeks: 15 }, 860, 'down', 0, ['production', 'staging']),
    project('recommendations', 'FEDERATION', { weeks: 9 }, 412, 'up', 5),
    project('internal-tools', 'STITCHING', { weeks: 6 }, 96, 'steady', 0, ['production']),
    project('sandbox', 'FEDERATION', { days: 9 }, 0, 'steady', 0, ['development']),
  ],
};
