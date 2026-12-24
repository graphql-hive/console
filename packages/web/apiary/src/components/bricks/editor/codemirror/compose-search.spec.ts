import { buildSchema } from 'graphql';
import { describe, expect, it } from 'vitest';
import { composeSearch } from './compose-search';

const schema = buildSchema(`
  type Review { rating: Int, verifiedPurchase: Boolean! }
  type Product { upc: ID!, reviews: [Review!]!, reviewCount: Int! }
  type Query { product(upc: ID!): Product, reviewers: [String!] }
`);

const query = `query Page {
  product(upc: "1") {
    reviews {
      rating
    }
  }
}`;

describe('composeSearch', () => {
  it('finds picked fields with their line and the fields that can be added, with where', () => {
    const found = composeSearch({ query, schema, cursor: 0, term: 'rev' });

    expect(found.picked).toEqual([
      {
        name: 'reviews',
        coordinate: 'Product.reviews',
        typeLabel: '[Review!]!',
        pos: query.indexOf('reviews'),
        line: 3,
      },
    ]);
    expect(found.addable.map(item => [item.coordinate, item.target.path.join('.')])).toEqual([
      ['Query.reviewers', 'reviewers'],
      ['Product.reviewCount', 'product.reviewCount'],
    ]);
    expect(
      composeSearch({ query, schema, cursor: 0, term: 'purchase' }).addable[0]?.target,
    ).toEqual({ rootOperation: 'query', path: ['product', 'reviews', 'verifiedPurchase'] });
    expect(composeSearch({ query, schema, cursor: 0, term: ' ' })).toEqual({
      picked: [],
      addable: [],
      elsewhere: [],
    });
  });

  it('finds fields the operation cannot reach yet, with the shortest path to each', () => {
    const wide = buildSchema(`
      type Author { fullName: String, reviews: [Review!]! }
      type Review { rating: Int, author: Author }
      type Product { upc: ID!, reviews: [Review!]! }
      type Query { product: Product, topAuthor: Author }
      type Mutation { writeReview(body: String!): Review }
    `);
    const found = composeSearch({
      query: '{ product { upc } }',
      schema: wide,
      cursor: 0,
      term: 're',
    });

    expect(found.addable.map(item => item.coordinate)).toEqual(['Product.reviews']);
    expect(
      found.elsewhere.map(item => [item.coordinate, item.target.rootOperation, item.target.path]),
    ).toEqual([
      ['Author.reviews', 'query', ['topAuthor', 'reviews']],
      ['Mutation.writeReview', 'mutation', ['writeReview']],
    ]);
  });
});
