import { buildSchema } from 'graphql';
import { describe, expect, it } from 'vitest';
import { composeMarks } from './compose-marks';

const schema = buildSchema(`
  type Price { amount: Int, currency: String }
  type Product { upc: ID!, name: String, price: Price, brand: String }
  type Query { product(upc: ID!): Product, products: [Product!]! }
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
      { line: 6, indent: 2, rows: ['products [Product!]!'] },
    ]);
  });

  it('offers the root fields for an empty document and nothing while the text does not parse', () => {
    expect(composeMarks({ query: '', schema })?.unused[0]?.rows.map(row => row.name)).toEqual([
      'product',
      'products',
    ]);
    expect(composeMarks({ query: 'query {', schema })).toBeUndefined();
    expect(composeMarks({ query, schema, unusedFields: false })?.unused).toEqual([]);
  });
});
