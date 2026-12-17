import { admin, billing, releaseManager, schemaReviewer, viewer } from '../roles';
import {
  inventoryChecks,
  inventoryClients,
  inventoryHistory,
  inventoryOperations,
  inventorySdl,
} from '../schemas/inventory';
import { searchClients, searchOperations, searchServices } from '../schemas/search';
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
import {
  storefrontApps,
  storefrontCdnTokens,
  storefrontCollections,
  storefrontPreflight,
  storefrontRegistryTokens,
  storefrontSettings,
} from '../schemas/storefront-target';
import type { Organization, Project, Target } from '../types';
import { environments, project, small } from './helpers';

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
  audit: [
    {
      ago: { hours: 5 },
      type: 'USER_JOINED',
      by: 'kim',
      metadata: { inviteeEmail: 'kim@example.com' },
    },
    {
      ago: { days: 1, hours: 3 },
      type: 'ROLE_UPDATED',
      by: 'sam',
      metadata: {
        roleName: 'Schema reviewer',
        updatedFields: '{"permissions":["schemaProposal:modify"]}',
      },
    },
    {
      ago: { weeks: 2 },
      type: 'USER_JOINED',
      by: 'tomas',
      metadata: { inviteeEmail: 'tomas@example.com' },
    },
    {
      ago: { weeks: 3 },
      type: 'ROLE_ASSIGNED',
      by: 'sam',
      metadata: { updatedMember: 'kai@example.com', previousMemberRole: 'Viewer' },
    },
    {
      ago: { weeks: 7 },
      type: 'ORGANIZATION_POLICY_UPDATED',
      by: 'nadia',
      metadata: { allowOverrides: true },
    },
    {
      ago: { weeks: 20 },
      type: 'ROLE_CREATED',
      by: 'sam',
      metadata: { roleName: 'Release manager' },
    },
    {
      ago: { weeks: 30 },
      type: 'ORGANIZATION_PLAN_UPDATED',
      by: 'lena',
      metadata: { previousPlan: 'HOBBY', newPlan: 'PRO' },
    },
  ],
  viewAs: [
    { person: 'sam', shows: 'Owner' },
    { person: 'alex', shows: 'View only' },
    { person: 'kim', shows: 'No access to any project' },
    { person: 'mira', shows: 'Two projects only' },
    { person: 'kai', shows: 'Two targets of one project' },
    { person: 'lena', shows: 'Billing only' },
  ],
  members: [
    {
      person: 'sam',
      role: 'Admin',
      owner: true,
      tokens: [
        { title: 'Laptop CLI', created: { weeks: 9 } },
        {
          title: 'Proposal scripts',
          description: 'Opens schema proposals from the design repository',
          created: { days: 24 },
          expiresIn: { days: 6 },
          permissions: ['project:describe', 'schemaProposal:describe', 'schemaProposal:modify'],
          assigned: [{ project: 'storefront-api' }],
        },
      ],
    },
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
      // More than a Schema reviewer may do, so the token is held to the role.
      tokens: [
        {
          title: 'Review helper',
          created: { weeks: 3 },
          permissions: ['project:describe', 'schemaCheck:approve', 'schemaVersion:publish'],
        },
      ],
    },
    { person: 'lena', role: 'Billing' },
    { person: 'alex', role: 'Viewer' },
    { person: 'tomas', role: 'Viewer', providers: ['GOOGLE', 'USERNAME_PASSWORD'] },
    // Given no project, so the organization shows and nothing in it does.
    { person: 'kim', role: 'Viewer', assigned: [] },
  ],
  integrations: { slack: true, github: ['acme/api', 'acme/inventory', 'acme/platform'] },
  invitations: [
    { email: 'devon@acme.example', role: 'Viewer', sent: { hours: 5 }, bounced: true },
    { email: 'priya@acme.example', role: 'Admin', sent: { days: 1 } },
    {
      email: 'jordan@acme.example',
      role: 'Viewer',
      sent: { days: 3 },
      assigned: [{ project: 'storefront-api' }],
    },
  ],
  policy: {
    updated: { weeks: 7 },
    rules: [
      {
        rule: 'require-description',
        severity: 'WARNING',
        options: { types: true, rootField: true },
      },
      { rule: 'description-style', severity: 'ERROR', options: { style: 'block' } },
      {
        rule: 'require-deprecation-date',
        severity: 'WARNING',
        options: { argumentName: 'deletionDate' },
      },
      {
        rule: 'naming-convention',
        severity: 'WARNING',
        options: {
          types: 'PascalCase',
          FieldDefinition: 'camelCase',
          EnumValueDefinition: 'UPPER_CASE',
        },
      },
      { rule: 'require-deprecation-reason', severity: 'ERROR' },
    ],
  },
  billing: {
    card: { brand: 'visa', last4: '4242', expMonth: 8, expiresInYears: 2 },
    address: {
      line1: '410 Harbor Street',
      line2: 'Floor 3',
      city: 'Portland',
      state: 'OR',
      postalCode: '97204',
      country: 'US',
    },
    invoiced: [
      50_000_000, 50_000_000, 40_000_000, 25_000_000, 25_000_000, 25_000_000, 10_000_000,
      10_000_000, 10_000_000, 5_000_000, 5_000_000, 5_000_000,
    ],
  },
  tickets: [
    {
      number: 4821,
      by: 'sam',
      subject: 'Usage reports rejected with 429 since this morning',
      description:
        'Since about 08:40 UTC our gateways get 429 from the usage endpoint for storefront-api / production. Nothing changed on our side overnight.',
      priority: 'URGENT',
      opened: { hours: 3 },
      replies: [
        {
          ago: { hours: 2, minutes: 40 },
          fromSupport: true,
          body: 'Thanks for the report. We see the rejections on our side and are looking into the limiter for your organization now.',
        },
        {
          ago: { minutes: 12 },
          fromSupport: true,
          body: 'A limiter setting was applied to your organization by mistake. It is reverted, and reports should be going through again. Can you confirm?',
        },
      ],
    },
    {
      number: 4807,
      by: 'nadia',
      subject: 'Check passes locally but fails in CI with the same SDL',
      description:
        'The inventory check passes with the CLI on a laptop and fails in the pipeline, with the same schema file and the same target.',
      priority: 'HIGH',
      opened: { days: 1 },
      replies: [
        {
          ago: { hours: 3 },
          fromSupport: true,
          body: 'Could you send the check ID of a failing run? The two runs may be comparing against different schema versions.',
        },
      ],
    },
    {
      number: 4790,
      by: 'mira',
      subject: 'Can we raise the operations limit before the sale?',
      description:
        'We expect about three times the usual traffic for a week at the end of the month. What is the best way to raise the limit for that time?',
      priority: 'NORMAL',
      opened: { days: 1, hours: 5 },
    },
    {
      number: 4712,
      by: 'sam',
      subject: 'Review links in emails open the wrong target',
      description:
        'The link in a schema proposal email opens staging, and the proposal is on production.',
      priority: 'HIGH',
      solved: true,
      opened: { weeks: 5, days: 2 },
      replies: [
        {
          ago: { weeks: 5 },
          fromSupport: true,
          body: 'This is fixed. Links in new emails open the proposal on its own target.',
        },
      ],
    },
    {
      number: 4655,
      by: 'sam',
      subject: 'Invoice shows the wrong billing address',
      description: 'Our last invoice still has the old office address on it.',
      priority: 'NORMAL',
      solved: true,
      opened: { weeks: 7, days: 3 },
      replies: [
        {
          ago: { weeks: 7 },
          fromSupport: true,
          body: 'The address is updated, and a corrected invoice is in your list.',
        },
      ],
    },
    {
      number: 4601,
      by: 'sam',
      subject: 'How do contracts treat tags on interfaces?',
      description:
        'If an interface is tagged and a type that implements it is not, is the type kept in the contract?',
      priority: 'NORMAL',
      solved: true,
      opened: { weeks: 10 },
      replies: [
        {
          ago: { weeks: 9, days: 6 },
          fromSupport: true,
          body: 'The type is kept only if it is tagged itself or reached from a field that is. The contract docs have an example of this case.',
        },
      ],
    },
  ],
  tokens: [
    {
      title: 'CI publish',
      description: 'Publishes and checks schemas from the main pipeline',
      created: { weeks: 40 },
      permissions: [
        'project:describe',
        'schemaCheck:create',
        'schemaVersion:publish',
        'appDeployment:create',
        'appDeployment:publish',
      ],
    },
    {
      title: 'Gateway usage reporting',
      created: { weeks: 16 },
      expiresIn: { weeks: 10 },
      permissions: ['usage:report', 'traces:report'],
      assigned: [
        { project: 'storefront-api', targets: ['production', 'staging'] },
        { project: 'checkout-gateway' },
      ],
    },
    {
      title: 'Schema check bot',
      description: 'Runs checks on pull requests',
      created: { weeks: 11 },
      expiresIn: { days: 20 },
      permissions: ['project:describe', 'schemaCheck:create'],
    },
  ],
  projects: [
    {
      ...storefront,
      // Stricter than the organization about descriptions.
      policy: {
        updated: { weeks: 2 },
        rules: [
          {
            rule: 'require-description',
            severity: 'ERROR',
            options: { types: true, rootField: true, FieldDefinition: true },
          },
        ],
      },
      tokens: [
        {
          title: 'Deploy from main',
          created: { weeks: 6 },
          expiresIn: { weeks: 6 },
          permissions: ['schemaCheck:create', 'schemaVersion:publish', 'appDeployment:publish'],
        },
        {
          title: 'Usage reporting production',
          created: { weeks: 30 },
          permissions: ['usage:report'],
          targets: ['production'],
        },
        {
          title: 'Storefront checks',
          description: "Replaced by the organization's Schema check bot",
          created: { weeks: 30 },
          expired: { weeks: 5 },
          permissions: ['project:describe', 'schemaCheck:create'],
        },
      ],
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
      // Staging and development were moved to the newest composition version to try it. Production
      // follows the project, and does not go together on it yet.
      targets: storefront.targets.map(target =>
        target.slug === 'production'
          ? {
              ...target,
              upgrade: {
                ran: { hours: 1, minutes: 18 },
                errors: [
                  'Interface field Actor.avatarUrl is not deprecated, so implementation field User.avatarUrl must not be deprecated.',
                ],
              },
              history: storefrontHistory,
              checks: storefrontChecks,
              contracts: storefrontContracts,
              proposals: storefrontProposals,
              alerts: storefrontAlerts,
              notify: ['Storefront alerts', 'Platform team', 'Release notes bot', 'Loyalty sync'],
              apps: storefrontApps,
              // The newest release goes out to everyone at once, so retiring is held back.
              appProtection: { enabled: true },
              cdnTokens: storefrontCdnTokens,
              collections: storefrontCollections,
              preflight: storefrontPreflight,
              settings: storefrontSettings,
              registryTokens: storefrontRegistryTokens,
            }
          : target.slug === 'development'
            ? {
                ...target,
                compositionVersion: 2,
                history: storefrontDevelopmentHistory,
                notify: ['Mobile guild'],
              }
            : target.slug === 'staging'
              ? {
                  ...target,
                  compositionVersion: 2,
                  upgrade: {
                    ran: { days: 1, hours: 6 },
                    supergraph: [
                      [
                        '@join__field(graph: USERS, override: "accounts")',
                        '@join__field(graph: USERS, override: "accounts", usedOverridden: false)',
                      ],
                    ],
                  },
                }
              : target.slug === 'load-test'
                ? { ...target, upgrade: { untried: true } }
                : target,
      ),
    },
    // Already on the newest composition version, so nothing is due here.
    small(
      {
        ...project('checkout-gateway', 'FEDERATION', { weeks: 112 }, 3_400_000, 'up', 41),
        compositionVersion: 2,
      },
      'cart',
      ['items: Int!', 'total: Int!', 'currency: String!'],
    ),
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
    // Ready for the newest composition version, which changes what its one contract serves.
    {
      ...small(project('partner-api', 'FEDERATION', { weeks: 40 }, 18_400, 'down', 1), 'partner', [
        'name: String!',
        'tier: String!',
      ]),
      targets: project('partner-api', 'FEDERATION', { weeks: 40 }, 18_400, 'down', 1).targets.map(
        target =>
          target.slug === 'production'
            ? {
                ...target,
                contracts: [{ name: 'resellers', created: { weeks: 31 }, exclude: ['internal'] }],
                upgrade: {
                  contracts: {
                    resellers: {
                      changes: [{ coordinate: 'Query.partners(first:)', change: 'Argument added' }],
                    },
                  },
                },
              }
            : target,
      ),
    },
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
