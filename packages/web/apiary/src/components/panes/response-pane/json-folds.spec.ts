import { describe, expect, it } from 'vitest';
import { byteSize, foldLine, listFolds, longestList } from './json-folds';

describe('listFolds', () => {
  it('folds the objects of a list that is long enough, and nothing else', () => {
    const value = {
      note: 'a } in a "string" [ does not count',
      short: [{ a: 1 }, { a: 2 }],
      long: [{ a: 1 }, { a: 2 }, { a: { b: [1, 2, 3] } }],
    };
    const text = JSON.stringify(value, null, 2);
    const folded = listFolds(text, 2).map(({ from, to }) => text.slice(from, to).trim());

    expect(folded).toEqual([
      '"a": 1',
      '"a": 2',
      '"a": {\n        "b": [\n          1,\n          2,\n          3\n        ]\n      }',
    ]);
    expect(listFolds(text, 3)).toEqual([]);
  });
});

describe('longestList and byteSize', () => {
  it('measure a response', () => {
    expect(longestList({ data: { a: [1, 2], b: { c: [1, 2, 3, [1]] } } })).toBe(4);
    expect(longestList({ data: null })).toBe(0);
    expect([412, 4120, 41_200, 1_240_000].map(byteSize)).toEqual([
      '412 B',
      '4.1 kB',
      '41 kB',
      '1.2 MB',
    ]);
  });
});

describe('foldLine', () => {
  it('shows the first property, shut when it opens another level', () => {
    expect(foldLine('\n      "name": "Table",\n      "price": 899\n    ')).toBe(
      ' "name": "Table", … ',
    );
    expect(foldLine('\n      "price": {\n        "amount": 899\n      }\n    ')).toBe(
      ' "price": {…}, … ',
    );
  });
});
