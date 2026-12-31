import type { Check, Contract, Proposal, Publish } from '../types';

const loyalty = /* GraphQL */ `
  extend schema @link(url: "https://specs.apollo.dev/federation/v2.3", import: ["@key"])

  type User @key(fields: "id") {
    id: ID!
    loyaltyPoints: Int!
    rewards: [Reward!]!
  }

  type Reward {
    id: ID!
    name: String!
    cost: Int!
  }

  type Query {
    rewards: [Reward!]!
  }
`;

const moneyAsFloat = [
  '  type Money @shareable {\n    amount: Int!',
  '  type Money @shareable {\n    amount: Float!',
] as const;

/** Production's publishes, newest first: one of each kind the History page shows. */
export const storefrontHistory: Publish[] = [
  {
    ago: { hours: 1 },
    by: 'nadia',
    commit: 'd91b7c4',
    service: 'users',
    was: [
      [
        '    avatarUrl: String\n    handle: String @deprecated\n  }',
        '    handle: String @deprecated\n  }',
      ],
      ['    avatarUrl: String @tag(name: "public")\n', ''],
      ['A person with an account in the store.', 'A person who can sign in.'],
    ],
  },
  {
    ago: { hours: 9 },
    by: 'alex',
    commit: '71e0a5b',
    service: 'products',
    was: [['    PRICE_UP\n    PRICE_DOWN\n', '    PRICE_UP\n']],
  },
  {
    ago: { days: 1 },
    by: 'tomas',
    commit: 'b19c3fe',
    service: 'billing',
    broke: [
      moneyAsFloat,
      ['    invoice: Invoice\n', '    invoice: Invoice\n    status: String!\n'],
    ],
  },
  {
    ago: { days: 1, hours: 4 },
    by: 'alex',
    commit: '5d07af2',
    service: 'orders',
    was: [
      ['    placedAt: DateTime!\n    buyer: User!\n', '    placedAt: DateTime!\n'],
      ['    quantity: Int!\n    unitPrice: Money!\n', '    quantity: Int!\n'],
    ],
  },
  {
    ago: { days: 5 },
    by: 'mira',
    commit: '0fa3d17',
    service: 'reviews',
    was: [
      [
        '    verifiedPurchase: Boolean!\n',
        '    verifiedPurchase: Boolean!\n    legacyScore: Int @deprecated(reason: "Use rating")\n',
      ],
    ],
  },
  { ago: { days: 5, hours: 6 }, by: 'renovate', commit: 'c8815de', service: 'orders' },
  { ago: { days: 6 }, by: 'kim', commit: '5c77e01', service: 'loyalty', removed: loyalty },
  {
    ago: { days: 6, hours: 5 },
    by: 'tomas',
    commit: '40b2c6a',
    service: 'products',
    was: [
      ['    "Who makes it."\n    brand: Brand! @tag(name: "public")\n', ''],
      ['  type Brand {\n    id: ID!\n    name: String!\n  }\n\n', ''],
    ],
  },
  { ago: { weeks: 1 }, by: 'kim', commit: '9d3f7e1', service: 'billing', added: true },
  { ago: { weeks: 2 }, by: 'nadia', commit: '2e6a0bd', service: 'users' },
];

/** Development's newest publish did not go together, so its gateways stay on the one before. */
export const storefrontDevelopmentHistory: Publish[] = [
  { ago: { hours: 12 }, by: 'tomas', commit: 'a7740e2', service: 'billing', broke: [moneyAsFloat] },
  { ago: { days: 2 }, by: 'github-actions', commit: 'c90b1ee', service: 'billing' },
];

/** Production's checks, newest first: every result the Checks page shows. */
export const storefrontChecks: Check[] = [
  {
    ago: { minutes: 4 },
    by: 'nadia',
    commit: 'e7b40d2',
    service: 'users',
    context: 'acme/api#412',
    change: [
      [
        '    "First and last name in one string."\n    fullName: String! @deprecated(reason: "Use displayName")\n',
        '',
      ],
      ['    legacyId: String\n', '    pronouns: String\n    lastSeenAt: String\n'],
      ['A person with an account in the store.', 'A person who can sign in to the store.'],
    ],
    policy: [
      {
        rule: 'require-description',
        message: 'Description is required for field "nickname" in type "User"',
        severity: 'warning',
        at: 'nickname: String @deprecated',
      },
    ],
  },
  {
    ago: { minutes: 18 },
    by: 'alex',
    commit: '3fa81c7',
    service: 'products',
    context: 'acme/api#409',
    change: [moneyAsFloat],
  },
  {
    ago: { minutes: 42 },
    by: 'alex',
    commit: '4d0a91c',
    service: 'reviews',
    context: 'acme/api#408',
    change: [
      ['    verifiedPurchase: Boolean!\n', '    helpfulCount: Int!\n    editedAt: String\n'],
    ],
    approved: {
      by: 'kim',
      ago: { minutes: 30 },
      comment: 'The mobile app stopped reading this last week. Safe to drop.',
    },
  },
  {
    ago: { minutes: 70 },
    by: 'nadia',
    commit: '90fe12a',
    service: 'users',
    context: 'acme/api#412',
    change: [
      [
        '    legacyId: String\n',
        '    legacyId: String\n    pronouns: String\n    lastSeenAt: String\n',
      ],
    ],
  },
  {
    ago: { minutes: 75 },
    by: 'renovate',
    commit: '77c0b3d',
    service: 'orders',
    context: 'acme/api#407',
  },
  {
    ago: { hours: 2 },
    by: 'tomas',
    commit: 'c52d8e0',
    service: 'orders',
    context: 'acme/api#406',
    change: [['    buyer: User!\n', '    buyer: User!\n    tracking_url: String\n']],
    policy: [
      {
        rule: 'naming-convention',
        message: 'Field "tracking_url" should be in camelCase format',
        severity: 'error',
        at: 'tracking_url: String',
      },
    ],
  },
  {
    ago: { hours: 3 },
    by: 'kim',
    commit: '1ab7f44',
    service: 'reviews',
    context: 'acme/api#405',
    change: [['reviews(first: Int = 3)', 'reviews(first: Int = 5)']],
  },
  {
    ago: { days: 1 },
    by: 'kim',
    commit: '3e88c5b',
    service: 'billing',
    context: 'release/2026-11',
    change: [['    pdfUrl: String!\n', '    pdfUrl: String!\n    dueAt: DateTime\n']],
  },
];

export const storefrontContracts: Contract[] = [
  { name: 'public-api', created: { weeks: 40 }, include: ['public'] },
  { name: 'partner-api', created: { weeks: 28 }, include: ['partner'] },
];

/** Merged into every storefront schema before it is checked or published. */
export const storefrontBaseSchema = `directive @cost(value: Int!) on FIELD_DEFINITION

scalar URL
`;

/** Production's proposals, newest first: one at every stage, and one that does not compose. */
export const storefrontProposals: Proposal[] = [
  {
    title: 'Add pronouns and last seen to User',
    description:
      'Clients want to show how a person likes to be addressed, and support wants to see when someone was last active. This adds two optional fields to User. Nothing is removed.',
    stage: 'OPEN',
    by: 'nadia',
    created: { days: 3 },
    updated: { hours: 2 },
    checks: [
      {
        ago: { hours: 2 },
        by: 'nadia',
        commit: '98fe12e',
        service: 'users',
        change: [
          [
            '    legacyId: String\n',
            '    legacyId: String\n    pronouns: String\n    lastSeenAt: String\n',
          ],
        ],
      },
    ],
    reviews: [
      {
        ago: { days: 2 },
        by: 'kai',
        coordinate: 'User.pronouns',
        service: 'users',
        body: 'Should this be nullable? Older clients send no pronouns and we would rather return null than an empty string.',
        replies: [
          { ago: { days: 2 }, by: 'nadia', body: 'Agreed, nullable. I will update the proposal.' },
        ],
      },
      {
        ago: { days: 1 },
        by: 'tomas',
        coordinate: 'User.pronouns',
        service: 'users',
        body: 'Is this a free-text field or an enum?',
        replies: [{ ago: { days: 1 }, by: 'nadia', body: 'Free text. People write their own.' }],
      },
    ],
  },
  {
    title: 'Resolve Order.total in billing',
    description:
      'Billing prints the order total on every invoice and asks orders for it each time. This lets billing resolve Order.total itself.',
    stage: 'OPEN',
    by: 'tomas',
    created: { days: 4 },
    updated: { days: 1 },
    checks: [
      {
        ago: { days: 1 },
        by: 'tomas',
        commit: 'b7c20d4',
        service: 'billing',
        change: [['    invoice: Invoice\n', '    invoice: Invoice\n    total: Money!\n']],
      },
    ],
    reviews: [
      {
        ago: { days: 1 },
        by: 'mira',
        body: 'billing can only add Order.total if orders marks it @shareable. Until then this does not compose.',
      },
    ],
  },
  {
    title: 'Remove User.fullName',
    description:
      'fullName has been deprecated in favor of displayName since the spring. This takes it out.',
    stage: 'OPEN',
    by: 'mira',
    created: { days: 6 },
    updated: { days: 5 },
    checks: [
      {
        ago: { days: 5 },
        by: 'mira',
        commit: '5e07a31',
        service: 'users',
        change: [
          [
            '    "First and last name in one string."\n    fullName: String! @deprecated(reason: "Use displayName")\n',
            '',
          ],
        ],
      },
    ],
    reviews: [
      {
        ago: { days: 5 },
        by: 'kai',
        coordinate: 'User.fullName',
        service: 'users',
        body: 'The product page still selects this. Can we keep it deprecated for one more release before removing it?',
      },
    ],
  },
  {
    title: 'Cursor pagination for product reviews',
    description:
      'Product.reviews returns a plain list, so a product with thousands of reviews cannot be paged. This adds a connection beside it.',
    stage: 'DRAFT',
    by: 'nadia',
    created: { days: 1 },
    checks: [
      {
        ago: { days: 1 },
        by: 'nadia',
        commit: '2d6f0c9',
        service: 'reviews',
        change: [
          [
            '    reviewCount: Int! @tag(name: "public")\n',
            '    reviewCount: Int! @tag(name: "public")\n    reviewPage(first: Int, after: ID): ReviewConnection!\n',
          ],
        ],
      },
    ],
  },
  {
    title: 'Loyalty points on Product',
    description: 'Shows how many points buying a product earns, for the new rewards program.',
    stage: 'APPROVED',
    by: 'kim',
    created: { weeks: 1 },
    updated: { days: 2 },
    checks: [
      {
        ago: { days: 3 },
        by: 'kim',
        commit: 'a3c7d10',
        service: 'products',
        change: [
          [
            '    brand: Brand! @tag(name: "public")\n',
            '    brand: Brand! @tag(name: "public")\n    "Points a customer earns by buying one."\n    loyaltyPoints: Int!\n',
          ],
        ],
      },
    ],
    reviews: [
      {
        ago: { days: 2 },
        by: 'sam',
        body: 'Looks good. Ship it with the next products release.',
        moved: 'APPROVED',
      },
    ],
  },
  {
    title: 'Brand on Product',
    description: 'Adds the brand that makes a product, so the store can filter and link by it.',
    stage: 'IMPLEMENTED',
    by: 'tomas',
    created: { weeks: 2 },
    updated: { days: 6, hours: 5 },
    checks: [
      {
        ago: { weeks: 1, days: 3 },
        by: 'tomas',
        commit: '40b2c6a',
        service: 'products',
        change: [
          [
            '    inStock: Boolean! @tag(name: "public") @tag(name: "partner")\n  }',
            '    inStock: Boolean! @tag(name: "public") @tag(name: "partner")\n    "Who makes it."\n    brand: Brand! @tag(name: "public")\n  }',
          ],
          ['  enum Sort {', '  type Brand {\n    id: ID!\n    name: String!\n  }\n\n  enum Sort {'],
        ],
      },
    ],
    reviews: [{ ago: { weeks: 1 }, by: 'nadia', moved: 'APPROVED' }],
  },
  {
    title: 'Remove the legacy cart id',
    description: 'PlaceOrderInput.legacyCartId is from the old checkout. Nothing should send it.',
    stage: 'CLOSED',
    by: 'mira',
    created: { weeks: 3 },
    updated: { weeks: 2 },
    checks: [
      {
        ago: { weeks: 3 },
        by: 'mira',
        commit: '7e19b42',
        service: 'orders',
        change: [['    legacyCartId: String\n', '']],
      },
    ],
    reviews: [
      {
        ago: { weeks: 2 },
        by: 'alex',
        body: 'The partner portal still sends it. Closing until they have moved.',
        moved: 'CLOSED',
      },
    ],
  },
];
