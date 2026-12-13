import { buildSchema } from 'graphql';
import { describe, expect, it } from 'vitest';
import { composeMarks } from './compose-marks';

const schema = buildSchema(`
  type Price { amount: Int, currency: String }
  type Product { upc: ID!, name: String, price: Price, brand: String }
  type Query {
    product(upc: ID!): Product
    products(first: Int, after: String): [Product!]!
    search(term: String!, limit: Int): [Product!]!
  }
`);

const query = `query Page($upc: ID!) {
  product(upc: $upc) {
    upc
    price { amount }
  }
}`;

describe('composeMarks', () => {
  it('marks picked fields, the types of open selections and the fields left out', () => {
    const marks = composeMarks({ query, schema });

    expect(marks?.picked.map(mark => mark.target.path.join('.'))).toEqual([
      'product',
      'product.upc',
      'product.price',
    ]);
    expect(marks?.types.map(mark => mark.label)).toEqual(['Product']);
    expect(
      marks?.unused.map(mark => ({
        line: query.slice(0, mark.pos).split('\n').length,
        indent: mark.indent,
        rows: mark.rows.map(row => `${row.name}${row.signature} ${row.typeLabel}`),
      })),
    ).toEqual([
      { line: 5, indent: 4, rows: ['name String', 'brand String'] },
      {
        line: 6,
        indent: 2,
        rows: ['products(…) [Product!]!', 'search(term: String!, …) [Product!]!'],
      },
    ]);
  });

  it('lists the arguments a picked field does not pass under the line it opens on', () => {
    const picked = `{
  products(first: 2) {
    upc
  }
  search(term: "a") { upc }
}`;
    const marks = composeMarks({ query: picked, schema });

    expect(
      marks?.arguments.map(mark => ({
        line: picked.slice(0, mark.pos).split('\n').length,
        indent: mark.indent,
        rows: mark.rows.map(row => `${row.name}: ${row.typeLabel}`),
        target: mark.rows[0]?.target,
      })),
    ).toEqual([
      {
        line: 3,
        indent: 4,
        rows: ['after: String'],
        target: { rootOperation: 'query', path: ['products'], argument: 'after' },
      },
      {
        line: 6,
        indent: 4,
        rows: ['limit: Int'],
        target: { rootOperation: 'query', path: ['search'], argument: 'limit' },
      },
    ]);
    expect(composeMarks({ query: picked, schema, unusedFields: false })?.arguments).toEqual([]);
  });

  it('offers the root fields for an empty document and nothing while the text does not parse', () => {
    expect(composeMarks({ query: '', schema })?.unused[0]?.rows.map(row => row.name)).toEqual([
      'product',
      'products',
      'search',
    ]);
    expect(composeMarks({ query: 'query {', schema })).toBeUndefined();
    expect(composeMarks({ query, schema, unusedFields: false })?.unused).toEqual([]);
  });
});
