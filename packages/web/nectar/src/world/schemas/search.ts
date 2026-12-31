import type { Client, Operation, Service } from '../types';

const catalogSearch = /* GraphQL */ `
  type SearchHit {
    upc: ID!
    name: String!
    "How well it matches, from 0 to 1."
    score: Float!
    highlights: [String!]!
  }

  type SearchPage {
    hits: [SearchHit!]!
    total: Int!
    nextCursor: ID
  }

  input SearchFilter {
    brand: String
    inStock: Boolean
    maxPrice: Int
  }

  type Query {
    searchProducts(term: String!, filter: SearchFilter, after: ID): SearchPage!
  }
`;

const suggestions = /* GraphQL */ `
  type Suggestion {
    text: String!
    "How many people searched for it this week."
    popularity: Int!
  }

  type Query {
    suggest(prefix: String!, limit: Int = 5): [Suggestion!]!
    trending(limit: Int = 10): [Suggestion!]!
  }
`;

/** Two services stitched into one API. */
export const searchServices: Service[] = [
  { name: 'catalog-search', sdl: catalogSearch },
  { name: 'suggestions', sdl: suggestions },
];

export const searchOperations: Operation[] = [
  {
    name: 'searchProducts',
    document: /* GraphQL */ `
      query searchProducts($term: String!, $filter: SearchFilter, $after: ID) {
        searchProducts(term: $term, filter: $filter, after: $after) {
          total
          nextCursor
          hits {
            upc
            name
            highlights
          }
        }
      }
    `,
  },
  {
    name: 'suggest',
    document: /* GraphQL */ `
      query suggest($prefix: String!) {
        suggest(prefix: $prefix) {
          text
        }
      }
    `,
  },
  {
    name: 'trending',
    document: /* GraphQL */ `
      query trending {
        trending {
          text
          popularity
        }
      }
    `,
  },
];

export const searchClients: Client[] = [
  { name: 'storefront-web', versions: ['4.12.0', '4.11.2'] },
  { name: 'storefront-ios', versions: ['3.8.1'] },
];
