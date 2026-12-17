/** The storefront schema the Lab screens run against, as in Figma's Lab frames. */
export const labSdl = `"""
An item for sale in the store.
"""
type Product {
  "Universal product code. Unique for every product."
  upc: ID!
  "The name shown in the store."
  name: String!
  "What one unit costs today."
  price: Money!
  "Whether it can be ordered right now."
  inStock: Boolean!
  "Who makes it."
  brand: Brand!
  "Reviews from customers, newest first."
  reviews(first: Int = 3): [Review!]!
  reviewCount: Int!
}

type Money {
  amount: Int!
  currency: String!
}

type Brand {
  id: ID!
  name: String!
}

type Review {
  id: ID!
  rating: Int!
  body: String!
  author: User!
  verifiedPurchase: Boolean!
}

type User {
  id: ID!
  fullName: String!
  reviews: [Review!]!
}

enum Sort {
  NEWEST
  PRICE_UP
  PRICE_DOWN
}

type Query {
  product(upc: ID!): Product
  products(sort: Sort, inStock: Boolean): [Product!]!
  search(term: String!): [Product!]!
}

type Mutation {
  writeReview(upc: ID!, rating: Int!, body: String!): Review!
}

type Subscription {
  orderUpdated(id: ID!): OrderUpdate!
}

type OrderUpdate {
  status: String!
  updatedAt: String!
}
`;

export const labQuery = `query productPage($upc: ID!, $reviews: Int = 3) {
  product(upc: $upc) {
    upc
    name
    price { amount currency }
    inStock
    reviews(first: $reviews) {
      rating
      body
      author { fullName }
    }
  }
}
`;

export const labVariables = `{
  "upc": "top-1"
}`;

export const labCollections = [
  {
    id: 'storefront',
    name: 'Storefront',
    operations: [
      { id: 'product-page', name: 'productPage', query: labQuery, variables: labVariables },
      {
        id: 'search',
        name: 'search',
        query:
          'query search($term: String!) {\n  search(term: $term) {\n    upc\n    name\n  }\n}\n',
      },
    ],
  },
  {
    id: 'checkout',
    name: 'Checkout',
    operations: [
      {
        id: 'order-updated',
        name: 'orderUpdated',
        query:
          'subscription orderUpdated($id: ID!) {\n  orderUpdated(id: $id) {\n    status\n    updatedAt\n  }\n}\n',
      },
    ],
  },
];

const counts = new Intl.NumberFormat('en-US', { notation: 'compact', maximumFractionDigits: 1 });

export const labText = {
  /** A field's requests in the last 30 days, as the note at the end of its row. */
  requests: (total: number) =>
    total > 0 ? `${counts.format(total).toLowerCase()} requests` : 'no requests in 30d',
  preflightViewOnly: 'Your role cannot change the preflight script.',
  // Figma draws no such state for Lab: a stand-in, since a page is never hidden for a permission.
  noAccess: {
    title: 'Lab',
    message:
      'You need the View laboratory permission on this target to open Lab. An organization admin can add it to your role.',
  },
  viewOnly: 'You can run this operation. Your role cannot save changes to it.',
  saveNote: 'Everyone who can open this target sees the collection.',
  preflightSharedWith: 'production',
  preflightScript: `const email = await lab.prompt("Email", "", { placeholder: "user@example.com" });
lab.environment.set("email", email);
console.info("Signed in as", email);
`,
};

/** What the host says about each field: how often it was requested in the last 30 days. */
export const labFieldNotes = new Map([
  ['Product.upc', { value: '48.2k requests' }],
  ['Product.name', { value: '47.9k requests' }],
  ['Product.price', { value: '44.0k requests' }],
  ['Product.inStock', { value: '12.4k requests' }],
  ['Product.brand', { value: '4.1k requests' }],
  ['Product.reviews', { value: '9.8k requests' }],
  ['Product.reviewCount', { value: 'no requests in 30d' }],
  ['Query.product', { value: '52.1k requests' }],
  ['Query.products', { value: '18.3k requests' }],
  ['Query.search', { value: '7.6k requests' }],
]);
