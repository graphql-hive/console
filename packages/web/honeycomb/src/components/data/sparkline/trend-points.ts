export type TrendPoints = {
  /** `x,y` pairs for an SVG 100 wide, x as a share of the width and y in px. */
  points: string;
  /** Where the last point sits, in px from the top. */
  end: number;
  /** No points, or every point the same: there is no trend to draw. */
  flat: boolean;
};

/** Places values on a line that rises from `top + range` (the lowest value) to `top` (the highest). */
export function trendPoints(data: readonly number[], top: number, range: number): TrendPoints {
  const low = Math.min(...data);
  const high = Math.max(...data);
  if (data.length < 2 || high === low) {
    return { points: '', end: top + range, flat: true };
  }
  const y = (value: number) =>
    Math.round((top + (1 - (value - low) / (high - low)) * range) * 10) / 10;
  const points = data
    .map((value, index) => `${Math.round((index / (data.length - 1)) * 1000) / 10},${y(value)}`)
    .join(' ');
  return { points, end: y(data[data.length - 1]!), flat: false };
}
