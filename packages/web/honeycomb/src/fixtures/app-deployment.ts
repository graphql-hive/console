import type { FactEntry, StatusProps } from '@graphql-hive/honeycomb-primitives';
import { appDeployments, appStatus, type AppDeploymentRow } from './apps';

export type AppOperation = {
  hash: string;
  /** Query, mutation or subscription, as its first letter. */
  kind: 'Q' | 'M' | 'S';
  name: string;
  document: string;
  /** The schema coordinates it reads. */
  fields: readonly string[];
};

const operation = (
  kind: AppOperation['kind'],
  name: string,
  hash: string,
  document: string,
  fields: readonly string[] = [],
): AppOperation => ({ kind, name, hash, document, fields });

// The ten operations Figma draws. Only checkout's document is drawn whole.
const drawn: AppOperation[] = [
  operation(
    'Q',
    'productPage',
    '7ff8c0d21e4a',
    'query productPage($id: ID!) {\n  product(id: $id) {\n    id\n    name\n    price { amount currency }\n    inStock\n  }\n}',
    ['Product.name', 'Product.price', 'Product.inStock'],
  ),
  operation(
    'M',
    'checkout',
    '6b1f3c09ad77',
    'mutation checkout($cartId: ID!, $card: CardInput!) {\n  checkout(cartId: $cartId) {\n    order {\n      id\n      items { product { name } inStock }\n    }\n    payment(card: $card) { status receiptUrl }\n  }\n}',
    ['Mutation.checkout', 'Order.items', 'Product.name'],
  ),
  operation(
    'M',
    'addToCart',
    'e07c52b1f93d',
    'mutation addToCart($id: ID!, $n: Int!) {\n  addToCart(productId: $id, quantity: $n) {\n    id\n    items { quantity }\n  }\n}',
    ['Mutation.addToCart', 'Cart.items'],
  ),
  operation(
    'Q',
    'accountMenu',
    'a41c77e0d58b',
    'query accountMenu {\n  me {\n    id\n    fullName\n    avatarUrl\n  }\n}',
    ['Query.me', 'User.fullName', 'User.avatarUrl'],
  ),
  operation(
    'Q',
    'orderHistory',
    '92fd3b18c6e2',
    'query orderHistory($first: Int!) {\n  me {\n    fullName\n    orders(first: $first) { id total placedAt }\n  }\n}',
    ['Query.me', 'User.fullName', 'User.orders'],
  ),
  operation(
    'Q',
    'search',
    '0ae64c5d7712',
    'query search($q: String!, $after: String) {\n  search(query: $q, after: $after) {\n    nodes { id name }\n    pageInfo { endCursor hasNextPage }\n  }\n}',
    ['Query.search', 'Product.name'],
  ),
  operation(
    'Q',
    'reviewList',
    '17c5e88b40af',
    'query reviewList($id: ID!) {\n  product(id: $id) {\n    reviews { id rating body author { fullName } }\n  }\n}',
    ['Product.reviews', 'Review.author', 'User.fullName'],
  ),
  operation(
    'M',
    'writeReview',
    '8e4a1c90bb36',
    'mutation writeReview($input: ReviewInput!) {\n  writeReview(input: $input) {\n    id\n    rating\n  }\n}',
    ['Mutation.writeReview', 'Review.rating'],
  ),
  operation(
    'S',
    'orderStatus',
    'd35b90f6c214',
    'subscription orderStatus($id: ID!) {\n  orderStatus(id: $id) {\n    status\n    updatedAt\n  }\n}',
    ['Subscription.orderStatus', 'Order.status'],
  ),
  operation('Q', 'anonymous', '49e1a27c83d0', '{ shop { name currency } }', ['Query.shop']),
];

const invented = [
  'cartBadge',
  'productGrid',
  'categoryNav',
  'storeLocator',
  'promoBanner',
  'shippingOptions',
  'addressBook',
  'paymentMethods',
  'recentlyViewed',
  'recommendations',
  'orderDetail',
  'returnRequest',
  'giftCards',
  'loyaltyPoints',
  'newsletter',
  'footerLinks',
];

/** A deployment's operations: the drawn ten, then invented queries up to its count. */
export const appOperations = (count: number): AppOperation[] =>
  Array.from({ length: count }, (_, index) => {
    if (index < drawn.length) {
      return drawn[index]!;
    }
    const at = index - drawn.length;
    const round = Math.floor(at / invented.length);
    const name = `${invented[at % invented.length]}${round === 0 ? '' : round + 1}`;
    return operation(
      'Q',
      name,
      ((index + 1) * 2_654_435_761).toString(16).padStart(12, '0').slice(-12),
      `query ${name} {\n  ${name} {\n    id\n  }\n}`,
      [`Query.${name}`],
    );
  });

export const appOperationLine = (document: string): string => document.replaceAll(/\s+/g, ' ');

export type AppOperationsFilters = {
  /** Part of a schema coordinate an operation reads: "User.fullName". */
  field: string;
  /** Part of an operation's name or document. */
  operation: string;
};

export const noAppOperationsFilters: AppOperationsFilters = { field: '', operation: '' };

export const appOperationsMatching = (
  operations: readonly AppOperation[],
  { field, operation: query }: AppOperationsFilters,
): AppOperation[] => {
  const coordinate = field.trim().toLowerCase();
  const words = query.trim().toLowerCase();
  return operations.filter(
    entry =>
      (coordinate === '' || entry.fields.some(used => used.toLowerCase().includes(coordinate))) &&
      (words === '' ||
        entry.name.toLowerCase().includes(words) ||
        entry.document.toLowerCase().includes(words)),
  );
};

type RetireAnswer = 'no' | 'maybe' | 'yes';

export type AppDeploymentPage = {
  row: AppDeploymentRow;
  /** "web-app 4.12.0". */
  name: string;
  overline: string;
  title: string;
  lede: string;
  facts: FactEntry[];
  /** Whether the app rules would let it be retired. Only an active deployment has an answer. */
  retire?: { answer: RetireAnswer; facts: FactEntry[]; refused?: string };
};

/** What a page says beyond the list's row: the times, and why a retire would be refused. */
export type AppDeploymentTimes = {
  created: string;
  published: string;
  lastUsed: string;
  retire?: { answer: RetireAnswer; created: string; lastUsed: string; refused?: string };
};

// What Figma draws beyond the list's row.
const drawnPages: Record<string, AppDeploymentTimes> = {
  'web-app@4.12.0': {
    created: '12 Nov 09:02',
    published: '12 Nov 09:05',
    lastUsed: '17 Nov 14:01',
    retire: {
      answer: 'no',
      created: '5 days ago, needs 3',
      lastUsed: 'today, needs 30 days',
      refused: 'it was used today, and needs 30 days unused',
    },
  },
  'admin@1.5.0': { created: '17 Nov 13:20', published: 'Not yet', lastUsed: 'Never' },
  'web-app@4.10.0': {
    created: '20 Oct 10:41',
    published: '20 Oct 10:44',
    lastUsed: '6 Nov 08:12',
  },
  'checkout-widget@0.9.0': {
    created: '20 Aug 15:02',
    published: '20 Aug 15:03',
    lastUsed: 'Never',
    retire: { answer: 'yes', created: '89 days ago, needs 3', lastUsed: 'never' },
  },
  'android@2.6.0': {
    created: '1 Sep 08:30',
    published: '1 Sep 08:31',
    lastUsed: '7 Oct 19:40',
    retire: { answer: 'maybe', created: '77 days ago, needs 3', lastUsed: '41 days ago, needs 30' },
  },
};

const answers: Record<RetireAnswer, { tone: StatusProps['tone']; label: string }> = {
  no: { tone: 'warning', label: 'No' },
  maybe: { tone: 'warning', label: 'Maybe, depending on traffic' },
  yes: { tone: 'success', label: 'Yes' },
};

const ago = (lastUsed: string) =>
  lastUsed
    .replace(/^1 min ago$/, '1 minute ago')
    .replace(/ min ago$/, ' minutes ago')
    .replace(/^1 hr ago$/, '1 hour ago')
    .replace(/ hr ago$/, ' hours ago');

/** A deployment's page, or nothing for one the target doesn't have. */
export const appDeploymentPage = (app: string, version: string): AppDeploymentPage | undefined => {
  const row = appDeployments.find(entry => entry.app === app && entry.version === version);
  return row ? appDeploymentPageFor(row, drawnPages[row.id]) : undefined;
};

/** The page of a deployment a screen has asked for, with its times when it has them. */
export const appDeploymentPageFor = (
  row: AppDeploymentRow,
  times?: AppDeploymentTimes,
): AppDeploymentPage => {
  const name = `${row.app} ${row.version}`;
  const never = row.lastUsed === 'Never';
  const status = appStatus(row);
  const created = row.created === 'Today' ? 'today' : `on ${row.created}`;
  const published = `Published on ${row.published} with ${row.operations} operations.`;

  const [title, lede] =
    row.status === 'pending'
      ? [
          `${name} isn’t published yet.`,
          `Created ${created} with ${row.operations} operations. Until it’s published, its operations aren’t served or checked.`,
        ]
      : row.status === 'retired'
        ? [
            `${name} was retired on ${row.retired}.`,
            `Its ${row.operations} operations are no longer served or checked. A retired deployment can’t be published again.`,
          ]
        : never
          ? [
              `${name} has never been used.`,
              `${published} If it should have been used, check that your server reports usage.`,
            ]
          : [
              `${name} was last used ${ago(row.lastUsed)}.`,
              `${published} Checks warn when a change would break any of them.`,
            ];

  // A deployment Figma draws no page for gets an answer from its row alone.
  const made = never ? 'yes' : row.unused ? 'maybe' : 'no';
  const answer = times?.retire?.answer ?? made;
  const usedFact = times?.retire?.lastUsed ?? (never ? 'never' : `${ago(row.lastUsed)}, needs 30`);

  return {
    row,
    name,
    overline: `App deployment · ${status.label}`,
    title,
    lede,
    facts: [
      { label: 'Status', kind: 'status', tone: status.tone, value: status.label },
      { label: 'App', value: row.app },
      { label: 'Version', value: row.version },
      { label: 'Created', value: times?.created ?? row.created },
      { label: 'Published', value: times?.published ?? row.published },
      { label: 'Last used', value: times?.lastUsed ?? row.lastUsed },
      { label: 'Operations', value: String(row.operations) },
    ],
    retire:
      row.status === 'active'
        ? {
            answer,
            facts: [
              {
                label: 'Answer',
                kind: 'status',
                tone: answers[answer].tone,
                value: answers[answer].label,
              },
              ...(times?.retire ? [{ label: 'Created', value: times.retire.created }] : []),
              { label: 'Last used', value: usedFact },
            ],
            refused:
              times?.retire?.refused ??
              (answer === 'no'
                ? `it was used ${ago(row.lastUsed)}, and needs 30 days unused`
                : undefined),
          }
        : undefined,
  };
};

const command = (
  verb: 'publish' | 'retire',
  row: AppDeploymentRow,
  target = 'acme/storefront-api/production',
) => [
  `hive app:${verb} \\`,
  `  --name "${row.app}" \\`,
  `  --version "${row.version}" \\`,
  `  --target "${target}"`,
];

export const appDeploymentText = {
  back: 'Apps',
  noOperations: {
    title: (name: string) => `${name} has no operations yet.`,
    lede: 'Created today. Upload its operations with hive app:create.',
    empty: 'No operations have been uploaded.',
  },
  fromCheck: {
    title: (matching: number, all: number, name: string, field: string) =>
      `${matching} of ${all} operations in ${name} use ${field}.`,
    lede: 'Opened from a check that breaks this field. Clear the filter to see every operation.',
  },
  notFound: {
    overline: 'App deployment',
    title: 'This app deployment can’t be found.',
    lede: 'Check the app name and version in the link, or whether it belongs to another target.',
  },
  couldntLoad: 'This app deployment couldn’t load.',
  retry: 'Retry',
  operations: 'Operations',
  columns: { operation: 'Operation', hash: 'Hash', document: 'Document' },
  filters: { field: 'Field', operation: 'Operation' },
  nothingMatches: 'No operations match this filter.',
  clear: 'Clear filters',
  showing: (shown: number, all: number) => `Showing ${shown} of ${all}`,
  loadMore: 'Load more',
  insights: (name: string) => `${name} in Insights`,
  lab: 'Open in Lab',
  about: 'About this deployment',
  canRetire: 'Can it be retired?',
  rules: 'App rules',
  command: 'Command',
  copy: 'Copy',
  copied: 'Copied',
  retire: {
    action: 'Retire',
    title: (name: string) => `Retire ${name}`,
    description:
      'Its operations stop being served as persisted documents, and checks stop looking at them. Run it in a terminal or in CI.',
    lines: (row: AppDeploymentRow, target?: string) => command('retire', row, target),
    note: (answer: RetireAnswer, refused?: string) =>
      [
        answer === 'no'
          ? `The app rules would refuse this today: ${refused}. Add --force to retire it anyway.`
          : answer === 'maybe'
            ? 'The app rules may refuse this today, depending on its share of traffic. Add --force to retire it anyway.'
            : undefined,
        'A retired deployment can’t be published again. The command needs an access token that can retire app deployments.',
      ]
        .filter(Boolean)
        .join(' '),
  },
  publish: {
    action: 'Publish',
    title: (name: string) => `Publish ${name}`,
    description:
      'Its operations start being served as persisted documents, and checks start looking at them. Run it in a terminal or in CI.',
    lines: (row: AppDeploymentRow, target?: string) => command('publish', row, target),
    note: 'The command needs an access token that can publish app deployments.',
  },
};
