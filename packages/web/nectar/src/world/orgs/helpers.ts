import { smallSchema } from '../schemas/small';
import type { Duration, Project, ProjectType, Target, Trend } from '../types';

const published: Record<string, Duration> = {
  production: { hours: 1 },
  staging: { days: 4 },
  development: { hours: 12 },
  preview: { days: 9 },
  'load-test': { days: 14 },
};

export const targets = (slugs: readonly string[]): Target[] =>
  slugs.map(slug => ({ slug, published: published[slug] ?? { days: 21 } }));

export const environments = ['production', 'staging', 'development'];

export const project = (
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

/** A project the tour passes by, with a short schema about one thing. */
export const small = (about: Project, thing: string, fields: readonly string[]): Project => ({
  ...about,
  ...smallSchema(about.type, thing, fields),
});
