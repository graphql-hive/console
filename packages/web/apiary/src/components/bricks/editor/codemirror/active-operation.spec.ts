import { describe, expect, it } from 'vitest';
import type { OperationRange } from './active-operation';
import {
  getActiveOperationName,
  getOperationRanges,
  selectActiveOperationIndex,
} from './active-operation';

const TWO_OPS = 'query A { a }\n\nquery B { b }';
// Offsets: A spans 0-12, the blank line is 13-14, B starts at 15.

/** Indexed access under noUncheckedIndexedAccess, narrowed for assertions. */
const at = (ranges: OperationRange[], i: number): OperationRange => {
  const range = ranges[i];
  if (!range) throw new Error(`no operation range at index ${i}`);
  return range;
};

describe('getOperationRanges', () => {
  it('returns each operation, named or not, in order, and leaves fragments out', () => {
    const ranges = getOperationRanges(TWO_OPS);
    expect(ranges.map(r => r.name)).toEqual(['A', 'B']);
    expect(at(ranges, 0).from).toBe(0);
    expect(at(ranges, 1).from).toBeGreaterThan(at(ranges, 0).to);
    expect(at(getOperationRanges('{ isTest }'), 0).name).toBeUndefined();
    expect(
      getOperationRanges('fragment F on Query { a }\nquery Named { ...F }').map(r => r.name),
    ).toEqual(['Named']);
  });

  it('returns [] for an incomplete query instead of throwing', () => {
    expect(getOperationRanges('query Foo {')).toEqual([]);
  });
});

describe('selectActiveOperationIndex', () => {
  const ranges = getOperationRanges(TWO_OPS);

  it.each([
    ['inside the first operation', 3, 0],
    ['inside the second', at(ranges, 1).from + 1, 1],
    ['at the start of the second', at(ranges, 1).from, 1],
    ['at the end of the first', at(ranges, 0).to, 0],
    // The blank line between the two belongs to the one that starts before it.
    ['between the two', at(ranges, 0).to + 1, 0],
  ])('picks the operation for a cursor %s', (_where, cursor, index) => {
    expect(selectActiveOperationIndex(ranges, cursor)).toBe(index);
  });

  it('picks the first operation before any, and none when there are none', () => {
    expect(selectActiveOperationIndex(getOperationRanges('   query A { a }'), 0)).toBe(0);
    expect(selectActiveOperationIndex([], 0)).toBe(-1);
  });
});

describe('getActiveOperationName', () => {
  it('returns the name of the operation under the cursor, if it has one', () => {
    expect(getActiveOperationName(TWO_OPS, 3)).toBe('A');
    expect(getActiveOperationName(TWO_OPS, TWO_OPS.length - 2)).toBe('B');
    expect(getActiveOperationName('{ isTest }', 2)).toBeUndefined();
  });
});
