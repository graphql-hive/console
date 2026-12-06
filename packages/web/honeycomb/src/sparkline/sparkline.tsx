import type { ReactElement } from 'react';
import { trendPoints } from './trend-points';
import { sparklineStyles } from './sparkline.css';

export type SparklineProps = {
  /** The values, oldest first. With none, or all the same, it draws the flat line for no traffic. */
  data: readonly number[];
  /** `area` fills under the line. */
  fill?: 'none' | 'area';
  /** `muted` is for a reference period, such as the previous 7 days. */
  tone?: 'default' | 'muted';
  /** Marks the latest point. */
  endDot?: boolean;
  /** In px, or `fill` to take the width it is given. */
  width?: number | 'fill';
  /** Says what the line shows, for assistive technology. Leave it out beside a number that says it. */
  label?: string;
};

// Figma's Sparkline is 28px tall: the line runs between 3px and 21px, the area down to the bottom,
// and the flat line sits at 24px.
const height = 28;
const top = 3;
const range = 18;
const flatAt = 24;

/** A small trend line for a stat or a list row, with no axes. */
export function Sparkline({
  data,
  fill = 'none',
  tone = 'default',
  endDot = false,
  width = 96,
  label,
}: SparklineProps): ReactElement {
  const { points, end, flat } = trendPoints(data, top, range);

  return (
    <span
      className={sparklineStyles.sparkline}
      style={{ width: width === 'fill' ? '100%' : width }}
      {...(label ? { role: 'img', 'aria-label': label } : { 'aria-hidden': true })}
    >
      <svg
        viewBox={`0 0 100 ${height}`}
        preserveAspectRatio="none"
        className={sparklineStyles.svg}
        aria-hidden
      >
        {flat ? (
          <line
            x1={0}
            x2={100}
            y1={flatAt}
            y2={flatAt}
            vectorEffect="non-scaling-stroke"
            className={sparklineStyles.flat[tone]}
          />
        ) : (
          <>
            {fill === 'area' ? (
              <polygon
                points={`0,${height} ${points} 100,${height}`}
                className={sparklineStyles.area[tone]}
              />
            ) : null}
            <polyline
              points={points}
              vectorEffect="non-scaling-stroke"
              className={sparklineStyles.line[tone]}
            />
          </>
        )}
      </svg>
      {endDot && !flat ? <span className={sparklineStyles.dot[tone]} style={{ top: end }} /> : null}
    </span>
  );
}
