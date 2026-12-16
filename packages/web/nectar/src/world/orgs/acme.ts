import { admin, billing, releaseManager, schemaReviewer, viewer } from '../roles';
import type { Duration, Organization, Project, ProjectType, Target } from '../types';

const targets = (...slugs: string[]): Target[] => slugs.map(slug => ({ slug }));

const environments = ['production', 'staging', 'development'];

const project = (
  slug: string,
  type: ProjectType,
  created: Duration,
  targetSlugs: readonly string[] = environments,
): Project => ({ slug, type, created, targets: targets(...targetSlugs) });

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
    project('storefront-api', 'FEDERATION', { weeks: 86 }, [
      ...environments,
      'preview',
      'load-test',
    ]),
    project('checkout-gateway', 'FEDERATION', { weeks: 112 }),
    project('checkout', 'SINGLE', { weeks: 104 }),
    project('identity', 'SINGLE', { days: 3 }, []),
    project('catalog', 'STITCHING', { weeks: 71 }, ['production', 'staging']),
    project('mobile-gateway', 'FEDERATION', { weeks: 64 }, [
      ...environments,
      'preview',
      'qa',
      'canary',
      'eu-west',
      'us-east',
      'load-test',
    ]),
    project('payments', 'SINGLE', { weeks: 58 }),
    project('search', 'STITCHING', { weeks: 49 }),
    project('partner-api', 'FEDERATION', { weeks: 40 }),
    project('notifications', 'SINGLE', { weeks: 37 }, ['production', 'staging']),
    project('inventory', 'SINGLE', { weeks: 33 }),
    project('billing', 'SINGLE', { weeks: 30 }, ['production', 'staging']),
    project('loyalty', 'SINGLE', { weeks: 22 }, ['production']),
    project('reviews', 'FEDERATION', { weeks: 19 }, ['production', 'staging']),
    project('shipping', 'SINGLE', { weeks: 15 }, ['production', 'staging']),
    project('recommendations', 'FEDERATION', { weeks: 9 }),
    project('internal-tools', 'STITCHING', { weeks: 6 }, ['production']),
    project('sandbox', 'FEDERATION', { days: 9 }, ['development']),
  ],
};
