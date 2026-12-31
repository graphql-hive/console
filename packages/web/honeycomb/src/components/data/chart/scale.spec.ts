import { linePoints, nearestIndex, nextIndex, runs } from './scale';

describe('linePoints', () => {
  it('draws every value while there is room, from edge to edge', () => {
    expect(linePoints([0, 5, 10], 100, 50, 10)).toBe('0,50 50,25 100,0');
  });

  it('keeps only the lowest and highest of each pixel column when there are more values than that', () => {
    // 12 values across 2 px: two columns of six.
    const values = [5, 1, 9, 4, 4, 4, 2, 8, 3, 3, 0, 3];
    const points = linePoints(values, 2, 10, 10).split(' ');

    expect(points).toHaveLength(4);
    expect(points.map(point => Number(point.split(',')[1]))).toEqual([9, 1, 2, 10]);
  });

  it('places a run inside the longer series it is part of', () => {
    expect(linePoints([10, 10], 100, 50, 10, 2, 5)).toBe('50,0 75,0');
  });
});

it('runs splits a series at its gaps and says where each run starts', () => {
  expect(runs([1, 2, null, null, 3, null])).toEqual([
    { first: 0, values: [1, 2] },
    { first: 4, values: [3] },
  ]);
});

it('nearestIndex stays inside the series', () => {
  expect(nearestIndex(0.5, 5)).toBe(2);
  expect(nearestIndex(-0.2, 5)).toBe(0);
  expect(nearestIndex(1.4, 5)).toBe(4);
});

describe('nextIndex', () => {
  it('starts from the near end when nothing is active', () => {
    expect(nextIndex('ArrowRight', undefined, 5, 2)).toBe(0);
    expect(nextIndex('ArrowLeft', undefined, 5, 2)).toBe(4);
  });

  it('stops at the ends, by step and by page', () => {
    expect(nextIndex('ArrowRight', 4, 5, 2)).toBe(4);
    expect(nextIndex('ArrowLeft', 0, 5, 2)).toBe(0);
    expect(nextIndex('PageDown', 3, 5, 2)).toBe(4);
    expect(nextIndex('PageUp', 1, 5, 2)).toBe(0);
    expect(nextIndex('Home', 3, 5, 2)).toBe(0);
    expect(nextIndex('End', 1, 5, 2)).toBe(4);
  });

  it('leaves other keys alone', () => {
    expect(nextIndex('Enter', 1, 5, 2)).toBeUndefined();
  });
});
