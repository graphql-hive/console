import { describe, expect, it, vi } from 'vitest';
import { eventsTable, findRows, responseSections } from './response-sections';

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
      ['product.reviews', '2 items'],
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
      ['errors', '1 error'],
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

  it('keeps every row of a long list, and finds rows by the text of any cell', () => {
    const items = Array.from({ length: 300 }, (_, id) => ({ id, name: `Table ${id}` }));

    const [section] = responseSections({ data: { items } });

    expect(section?.rows).toHaveLength(300);
    expect(section?.detail).toBe('300 items');
    expect(findRows(section?.rows ?? [], ' table 29').map(row => row.key)).toEqual([
      '29',
      '290',
      '291',
      '292',
      '293',
      '294',
      '295',
      '296',
      '297',
      '298',
      '299',
    ]);
  });
});

describe('eventsTable', () => {
  it('reads only the new event when one more arrives', () => {
    const event = (at: number) => ({
      at,
      result: JSON.stringify({ data: { orderUpdated: { status: `step ${at}` } } }),
    });
    const time = (at: number) => String(at);
    const first = Array.from({ length: 100 }, (_, index) => event(100 - index));
    const before = eventsTable(first, time);

    const parse = vi.spyOn(JSON, 'parse');
    const newest = event(101);
    const after = eventsTable([newest, ...first], time);
    const parsed = parse.mock.calls.map(([text]) => text);
    parse.mockRestore();

    expect(new Set(parsed)).toEqual(new Set([newest.result]));
    expect(after.rows).toHaveLength(101);
    // An event keeps its row when others arrive.
    expect(after.rows[1]?.key).toBe(before.rows[0]?.key);
  });
});
