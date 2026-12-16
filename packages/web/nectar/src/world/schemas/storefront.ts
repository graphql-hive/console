import type { Client, Operation, Service } from '../types';

const federation = (...imports: string[]) =>
  `extend schema @link(url: "https://specs.apollo.dev/federation/v2.3", import: [${imports.map(name => `"${name}"`).join(', ')}])\n`;

const users = /* GraphQL */ `
  ${federation('@key', '@inaccessible', '@override', '@tag')}
  interface Node {
    id: ID!
  }

  """
  Someone who acts in the store: a customer, or a member of staff.
  """
  interface Actor implements Node {
    id: ID!
    "The name shown beside everything they do."
    displayName: String!
    avatarUrl: String
    handle: String @deprecated
  }

  """
  A person with an account in the store.
  """
  type User implements Actor & Node @key(fields: "id") {
    "Stable across renames. Use it as the cache key."
    id: ID!
    "The name shown beside everything this person does."
    displayName: String! @tag(name: "public")
    "Where receipts and order updates are sent."
    email: String! @override(from: "accounts")
    avatarUrl: String @tag(name: "public")
    "First and last name in one string."
    fullName: String! @deprecated(reason: "Use displayName")
    handle: String @deprecated
    nickname: String @deprecated
    legacyId: String
    internalNotes: String @inaccessible
  }

  type Query {
    "The person signed in, if anyone is."
    me: User
    user(id: ID!): User @tag(name: "partner")
  }
`;

const products = /* GraphQL */ `
  ${federation('@key', '@shareable', '@tag')}
  """
  An item for sale in the store.
  """
  type Product @key(fields: "upc") {
    "Universal product code. Unique for every product."
    upc: ID! @tag(name: "public") @tag(name: "partner")
    "The name shown in the store."
    name: String! @tag(name: "public") @tag(name: "partner")
    "What one unit costs today."
    price: Money! @tag(name: "public") @tag(name: "partner")
    "Whether it can be ordered right now."
    inStock: Boolean! @tag(name: "public") @tag(name: "partner")
    "Who makes it."
    brand: Brand! @tag(name: "public")
  }

  type Money @shareable {
    amount: Int!
    currency: String!
  }

  type Brand {
    id: ID!
    name: String!
  }

  enum Sort {
    NEWEST
    PRICE_UP
    PRICE_DOWN
  }

  type Query {
    product(upc: ID!): Product @tag(name: "public") @tag(name: "partner")
    products(sort: Sort, inStock: Boolean): [Product!]! @tag(name: "public") @tag(name: "partner")
    search(term: String!): [Product!]! @tag(name: "public")
  }
`;

const reviews = /* GraphQL */ `
  ${federation('@key', '@tag')}
  type Review @key(fields: "id") {
    id: ID!
    rating: Int!
    body: String!
    author: User!
    verifiedPurchase: Boolean!
  }

  type ReviewConnection {
    nodes: [Review!]!
    endCursor: ID
    hasNextPage: Boolean!
  }

  type Product @key(fields: "upc") {
    upc: ID!
    "Reviews from customers, newest first."
    reviews(first: Int = 3): [Review!]! @tag(name: "public")
    reviewCount: Int! @tag(name: "public")
  }

  type User @key(fields: "id") {
    id: ID!
    "Reviews this person wrote, newest first."
    reviews(
      "How many to return."
      first: Int
      "The cursor to start after."
      after: ID
    ): ReviewConnection!
  }

  type Mutation {
    writeReview(upc: ID!, rating: Int!, body: String!): Review!
  }
`;

const orders = /* GraphQL */ `
  ${federation('@key', '@shareable', '@tag')}
  "A moment in time, as an ISO 8601 string."
  scalar DateTime

  """
  What a customer bought in one checkout.
  """
  type Order @key(fields: "id") {
    id: ID!
    status: OrderStatus!
    items: [OrderItem!]!
    total: Money!
    placedAt: DateTime!
    buyer: User!
  }

  type OrderItem {
    product: Product!
    quantity: Int!
    unitPrice: Money!
  }

  enum OrderStatus {
    PLACED
    PAID
    SHIPPED
    DELIVERED
    CANCELLED
  }

  type Money @shareable {
    amount: Int!
    currency: String!
  }

  type Product @key(fields: "upc", resolvable: false) {
    upc: ID!
  }

  type User @key(fields: "id") {
    id: ID!
    "This person's orders, newest first."
    orders(first: Int = 10): [Order!]!
  }

  input PlaceOrderInput {
    items: [OrderItemInput!]!
    couponCode: String
    legacyCartId: String
  }

  input OrderItemInput {
    upc: ID!
    quantity: Int! = 1
  }

  type OrderUpdate {
    status: String!
    updatedAt: String!
  }

  type Query {
    order(id: ID!): Order @tag(name: "partner")
  }

  type Mutation {
    placeOrder(input: PlaceOrderInput!): Order!
  }

  type Subscription {
    orderUpdated(id: ID!): OrderUpdate!
  }
`;

const billing = /* GraphQL */ `
  ${federation('@key', '@shareable')}
  "A moment in time, as an ISO 8601 string."
  scalar DateTime

  type Order @key(fields: "id") {
    id: ID!
    "How paying for the order went."
    payment: PaymentResult!
    invoice: Invoice
  }

  union PaymentResult = PaymentSucceeded | PaymentDeclined | PaymentPending

  type PaymentSucceeded {
    paidAt: DateTime!
    amount: Money!
  }

  type PaymentDeclined {
    reason: String!
    retryAllowed: Boolean!
  }

  type PaymentPending {
    since: DateTime!
  }

  type Invoice {
    id: ID!
    total: Money!
    pdfUrl: String!
  }

  type Money @shareable {
    amount: Int!
    currency: String!
  }
`;

/** The storefront's subgraphs. The Lab, the type pages and the SDL views all show this schema. */
export const storefrontServices: Service[] = [
  { name: 'users', sdl: users },
  { name: 'products', sdl: products },
  { name: 'reviews', sdl: reviews },
  { name: 'orders', sdl: orders },
  { name: 'billing', sdl: billing },
];

// The three apps customers shop in. The partner portal and the back office send less.
const shoppers = ['storefront-web', 'storefront-ios', 'storefront-android'];

export const storefrontOperations: Operation[] = [
  {
    name: 'productPage',
    share: 30,
    latency: 120,
    clients: shoppers,
    document: /* GraphQL */ `
      query productPage($upc: ID!, $reviews: Int = 3) {
        product(upc: $upc) {
          upc
          name
          price {
            amount
            currency
          }
          inStock
          reviews(first: $reviews) {
            rating
            body
            author {
              fullName
            }
          }
        }
      }
    `,
  },
  {
    name: 'productList',
    share: 22,
    latency: 95,
    clients: shoppers,
    document: /* GraphQL */ `
      query productList($sort: Sort, $inStock: Boolean) {
        products(sort: $sort, inStock: $inStock) {
          upc
          name
          price {
            amount
            currency
          }
          brand {
            name
          }
          reviewCount
        }
      }
    `,
  },
  {
    name: 'search',
    share: 14,
    latency: 60,
    clients: shoppers,
    document: /* GraphQL */ `
      query search($term: String!) {
        search(term: $term) {
          upc
          name
        }
      }
    `,
  },
  {
    name: 'viewer',
    share: 12,
    latency: 35,
    document: /* GraphQL */ `
      query viewer {
        me {
          id
          displayName
          avatarUrl
          email
        }
      }
    `,
  },
  {
    name: 'orderHistory',
    share: 6,
    latency: 140,
    clients: shoppers,
    document: /* GraphQL */ `
      query orderHistory($first: Int) {
        me {
          id
          orders(first: $first) {
            id
            status
            placedAt
            total {
              amount
              currency
            }
          }
        }
      }
    `,
  },
  {
    name: 'orderDetails',
    share: 5,
    latency: 180,
    failing: 0.012,
    document: /* GraphQL */ `
      query orderDetails($id: ID!) {
        order(id: $id) {
          id
          status
          items {
            quantity
            product {
              upc
              name
            }
          }
          payment {
            __typename
            ... on PaymentSucceeded {
              paidAt
            }
            ... on PaymentDeclined {
              reason
            }
          }
          invoice {
            pdfUrl
          }
        }
      }
    `,
  },
  {
    name: 'myReviews',
    share: 2,
    latency: 90,
    clients: shoppers,
    document: /* GraphQL */ `
      query myReviews($first: Int, $after: ID) {
        me {
          id
          reviews(first: $first, after: $after) {
            nodes {
              id
              rating
              body
            }
            hasNextPage
            endCursor
          }
        }
      }
    `,
  },
  {
    name: 'writeReview',
    share: 1.5,
    latency: 160,
    failing: 0.02,
    clients: shoppers,
    document: /* GraphQL */ `
      mutation writeReview($upc: ID!, $rating: Int!, $body: String!) {
        writeReview(upc: $upc, rating: $rating, body: $body) {
          id
          rating
          verifiedPurchase
        }
      }
    `,
  },
  {
    name: 'placeOrder',
    share: 4,
    latency: 320,
    failing: 0.03,
    clients: shoppers,
    document: /* GraphQL */ `
      mutation placeOrder($input: PlaceOrderInput!) {
        placeOrder(input: $input) {
          id
          status
          total {
            amount
            currency
          }
        }
      }
    `,
  },
  {
    name: 'orderUpdated',
    share: 3.5,
    latency: 20,
    clients: shoppers,
    document: /* GraphQL */ `
      subscription orderUpdated($id: ID!) {
        orderUpdated(id: $id) {
          status
          updatedAt
        }
      }
    `,
  },
];

export const storefrontClients: Client[] = [
  { name: 'storefront-web', share: 45, versions: ['4.12.0', '4.11.2', '4.10.0'] },
  { name: 'storefront-ios', share: 25, versions: ['3.8.1', '3.7.0'] },
  { name: 'storefront-android', share: 20, versions: ['3.8.0', '3.6.4'] },
  { name: 'partner-portal', share: 4, versions: ['1.4.0'] },
  { name: 'back-office', share: 6, versions: ['2.0.3', '2.0.2'] },
];
