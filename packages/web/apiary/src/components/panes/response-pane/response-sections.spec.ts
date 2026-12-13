import { describe, expect, it } from 'vitest';
import { responseSections, ROW_LIMIT } from './response-sections';

describe('responseSections', () => {
  it('gives an object a table of its fields and a list of objects a table of its own', () => {
    const sections = responseSections({
      data: {
        product: {
          upc: 'top-1',
          price: { amount: 899 },
          inStock: true,
          reviews: [{ rating: 5, author: { fullName: 'User One' } }, { rating: 3 }],
        },
      },
    });

    expect(sections.map(section => [section.title, section.detail])).toEqual([
      ['product', '1 object'],
      ['product.reviews', '2 of 2 items'],
    ]);
    expect(sections[0]?.rows.map(row => row.cells)).toEqual([
      { field: 'upc', value: { kind: 'string', value: '"top-1"' } },
      { field: 'price.amount', value: { kind: 'number', value: '899' } },
      { field: 'inStock', value: { kind: 'keyword', value: 'true' } },
    ]);
    expect(sections[1]?.columns.map(column => column.key)).toEqual(['rating', 'author.fullName']);
    expect(sections[1]?.rows[1]?.cells).toEqual({ rating: { kind: 'number', value: '3' } });
  });

  it('puts errors first, then what did come back', () => {
    const sections = responseSections({
      errors: [{ message: 'Not found', path: ['product', 0], extensions: { code: 'NOT_FOUND' } }],
      data: { product: null },
    });

    expect(sections.map(section => [section.title, section.detail])).toEqual([
      ['errors', '1 of 1'],
      ['data', 'what did come back'],
    ]);
    expect(sections[0]?.rows[0]?.cells).toEqual({
      message: 'Not found',
      path: 'product.0',
      code: 'NOT_FOUND',
    });
    expect(sections[1]?.rows[0]?.cells).toEqual({
      field: 'product',
      value: { kind: 'keyword', value: 'null' },
    });
  });

  it('cuts a long list and says how many rows are shown', () => {
    const items = Array.from({ length: ROW_LIMIT + 5 }, (_, id) => ({ id }));

    const [section] = responseSections({ data: { items } });

    expect(section?.rows).toHaveLength(ROW_LIMIT);
    expect(section?.detail).toBe(`${ROW_LIMIT} of ${ROW_LIMIT + 5} items`);
  });
});
