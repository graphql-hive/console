import { admin, billing, releaseManager, schemaReviewer, viewer } from '../roles';
import {
  inventoryChecks,
  inventoryClients,
  inventoryHistory,
  inventoryOperations,
  inventorySdl,
} from '../schemas/inventory';
import { searchClients, searchOperations, searchServices } from '../schemas/search';
import { smallSchema } from '../schemas/small';
import { storefrontClients, storefrontOperations, storefrontServices } from '../schemas/storefront';
import {
  storefrontAlerts,
  storefrontChannels,
  storefrontFilters,
} from '../schemas/storefront-alerts';
import {
  storefrontBaseSchema,
  storefrontChecks,
  storefrontContracts,
  storefrontDevelopmentHistory,
  storefrontHistory,
  storefrontProposals,
} from '../schemas/storefront-history';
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

/** A project the tour passes by, with a short schema about one thing. */
const small = (about: Project, thing: string, fields: readonly string[]): Project => ({
  ...about,
  ...smallSchema(about.type, thing, fields),
});

/** Gives a project's production target its written publishes and checks. */
const withHistory = (
  about: Project,
  history: Target['history'],
  checks: Target['checks'],
): Project => ({
  ...about,
  targets: about.targets.map(target =>
    target.slug === 'production' ? { ...target, history, checks } : target,
  ),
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
  operations: 50_000_000,
  tracing: true,
  roles: [admin, viewer, schemaReviewer, releaseManager, billing],
  members: [
    { person: 'sam', role: 'Admin', owner: true },
    { person: 'nadia', role: 'Admin', providers: ['GITHUB'] },
    {
      person: 'mira',
      role: 'Schema reviewer',
      assigned: [{ project: 'storefront-api' }, { project: 'checkout-gateway' }],
    },
    {
      person: 'kai',
      role: 'Schema reviewer',
      assigned: [{ project: 'storefront-api', targets: ['production', 'staging'] }],
    },
    { person: 'lena', role: 'Billing' },
    { person: 'alex', role: 'Viewer' },
    { person: 'tomas', role: 'Viewer', providers: ['GOOGLE', 'USERNAME_PASSWORD'] },
    { person: 'kim', role: 'Viewer' },
  ],
  invitations: [
    { email: 'priya@acme.example', role: 'Admin', sent: { days: 1 } },
    {
      email: 'jordan@acme.example',
      role: 'Viewer',
      sent: { days: 3 },
      assigned: [{ project: 'storefront-api' }],
    },
  ],
  projects: [
    {
      ...storefront,
      // A bad afternoon two days ago, for the charts and the alerts to show.
      traffic: {
        weekly: 1_200_000,
        trend: 'up',
        incident: { daysAgo: 2, atHour: 13, hours: 3 },
        traced: 0.035,
      },
      schema: { services: storefrontServices },
      operations: storefrontOperations,
      clients: storefrontClients,
      baseSchema: storefrontBaseSchema,
      channels: storefrontChannels,
      filters: storefrontFilters,
      targets: storefront.targets.map(target =>
        target.slug === 'production'
          ? {
              ...target,
              history: storefrontHistory,
              checks: storefrontChecks,
              contracts: storefrontContracts,
              proposals: storefrontProposals,
              alerts: storefrontAlerts,
            }
          : target.slug === 'development'
            ? { ...target, history: storefrontDevelopmentHistory }
            : target,
      ),
    },
    small(project('checkout-gateway', 'FEDERATION', { weeks: 112 }, 3_400_000, 'up', 41), 'cart', [
      'items: Int!',
      'total: Int!',
      'currency: String!',
    ]),
    small(project('checkout', 'SINGLE', { weeks: 104 }, 884_000, 'steady', 6), 'checkoutSession', [
      'status: String!',
      'expiresAt: String!',
    ]),
    { slug: 'identity', type: 'SINGLE', created: { days: 3 }, targets: [] },
    small(
      project('catalog', 'STITCHING', { weeks: 71 }, 240_000, 'down', 3, ['production', 'staging']),
      'collection',
      ['name: String!', 'productCount: Int!'],
    ),
    small(
      project('mobile-gateway', 'FEDERATION', { weeks: 64 }, 96_300, 'up', 27, [
        ...environments,
        'preview',
        'qa',
        'canary',
        'eu-west',
        'us-east',
        'load-test',
      ]),
      'screen',
      ['title: String!', 'layout: String!'],
    ),
    small(project('payments', 'SINGLE', { weeks: 58 }, 71_100, 'steady', 2), 'payment', [
      'amount: Int!',
      'currency: String!',
      'status: String!',
    ]),
    {
      ...project('search', 'STITCHING', { weeks: 49 }, 42_900, 'up', 4),
      schema: { services: searchServices },
      operations: searchOperations,
      clients: searchClients,
    },
    small(project('partner-api', 'FEDERATION', { weeks: 40 }, 18_400, 'down', 1), 'partner', [
      'name: String!',
      'tier: String!',
    ]),
    small(
      project('notifications', 'SINGLE', { weeks: 37 }, 9_200, 'steady', 1, [
        'production',
        'staging',
      ]),
      'notification',
      ['channel: String!', 'sentAt: String', 'read: Boolean!'],
    ),
    {
      ...withHistory(
        project('inventory', 'SINGLE', { weeks: 33 }, 5_100, 'steady', 0),
        inventoryHistory,
        inventoryChecks,
      ),
      schema: { sdl: inventorySdl },
      operations: inventoryOperations,
      clients: inventoryClients,
    },
    small(
      project('billing', 'SINGLE', { weeks: 30 }, 2_500, 'down', 1, ['production', 'staging']),
      'invoice',
      ['total: Int!', 'dueAt: String!', 'paid: Boolean!'],
    ),
    small(
      project('loyalty', 'SINGLE', { weeks: 22 }, 1_900, 'up', 2, ['production']),
      'loyaltyAccount',
      ['points: Int!', 'tier: String!'],
    ),
    small(
      project('reviews', 'FEDERATION', { weeks: 19 }, 1_100, 'steady', 3, [
        'production',
        'staging',
      ]),
      'review',
      ['rating: Int!', 'body: String!'],
    ),
    small(
      project('shipping', 'SINGLE', { weeks: 15 }, 860, 'down', 0, ['production', 'staging']),
      'parcel',
      ['carrier: String!', 'trackingCode: String!', 'delivered: Boolean!'],
    ),
    small(project('recommendations', 'FEDERATION', { weeks: 9 }, 412, 'up', 5), 'recommendation', [
      'upc: ID!',
      'score: Float!',
    ]),
    small(
      project('internal-tools', 'STITCHING', { weeks: 6 }, 96, 'steady', 0, ['production']),
      'featureFlag',
      ['name: String!', 'enabled: Boolean!'],
    ),
    small(
      project('sandbox', 'FEDERATION', { days: 9 }, 0, 'steady', 0, ['development']),
      'example',
      ['name: String!'],
    ),
  ],
};
