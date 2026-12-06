const round = (value: number) => Math.round(value * 10) / 10;

/**
 * The points of a line across `width` px, for an SVG polyline. Past two points per pixel a line
 * only needs each pixel column's lowest and highest value, so that is all it keeps.
 */
export function linePoints(
  values: readonly number[],
  width: number,
  height: number,
  yMax: number,
): string {
  const x = (index: number) => (index / (values.length - 1)) * width;
  const y = (value: number) => height - (value / yMax) * height;
  if (values.length <= width * 2) {
    return values.map((value, index) => `${round(x(index))},${round(y(value))}`).join(' ');
  }
  const out: string[] = [];
  const perColumn = values.length / width;
  for (let column = 0; column < width; column++) {
    const from = Math.floor(column * perColumn);
    const to = Math.min(values.length, Math.floor((column + 1) * perColumn));
    let low = from;
    let high = from;
    for (let index = from; index < to; index++) {
      if (values[index]! < values[low]!) low = index;
      if (values[index]! > values[high]!) high = index;
    }
    for (const index of low < high ? [low, high] : [high, low]) {
      out.push(`${round(x(index))},${round(y(values[index]!))}`);
    }
  }
  return out.join(' ');
}

/** The point nearest a pointer, from its share of the plot's width. */
export const nearestIndex = (share: number, count: number): number =>
  Math.max(0, Math.min(count - 1, Math.round(share * (count - 1))));

/** Moves the active point with the keyboard. Returns undefined for a key that isn't handled. */
export const nextIndex = (key: string, active: number | undefined, count: number, page: number) => {
  const from = active ?? -1;
  switch (key) {
    case 'ArrowRight':
      return Math.min(count - 1, from + 1);
    case 'ArrowLeft':
      return Math.max(0, (active ?? count) - 1);
    case 'PageDown':
      return Math.min(count - 1, from + page);
    case 'PageUp':
      return Math.max(0, (active ?? count) - page);
    case 'Home':
      return 0;
    case 'End':
      return count - 1;
    default:
      return undefined;
  }
};
