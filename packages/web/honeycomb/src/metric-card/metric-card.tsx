import { useId, type ReactElement, type ReactNode } from 'react';
import { trendPoints } from '../sparkline/trend-points';
import type { StatTone } from '../stat/stat';
import { metricCardStyles } from './metric-card.css';

export type MetricCardSeries = {
  /** The series' name, set in the code font: a subgraph, a client. */
  label: ReactNode;
  /** Its value, already formatted: "212 ms". */
  value: ReactNode;
  /** Its part of the bar. The shares are compared with each other, so any unit works. */
  share: number;
};

export type MetricCardProps = {
  /** What the card measures, such as "Operations · 7 days". */
  label: ReactNode;
} & (
  | {
      /** `trend` is one number over time. */
      type?: 'trend';
      /** The number, already formatted: "48.2M". */
      value: ReactNode;
      /** How it moved, with its arrow: "↑ 8.1%". */
      change?: ReactNode;
      /** Colors the change by meaning, not direction. */
      tone?: StatTone;
      /** The values, oldest first. */
      data: readonly number[];
    }
  | {
      /** `breakdown` is one total split into up to six series. */
      type: 'breakdown';
      items: readonly MetricCardSeries[];
    }
);

// Figma's trend chart is 64px tall: the line runs between 9px and 52px and the area fades out
// toward the bottom.
const height = 64;
const top = 9;
const range = 43;

const colors = [1, 2, 3, 4, 5, 6] as const;

type MetricCardItemProps = MetricCardSeries & { color: (typeof colors)[number] };

function MetricCardSegment({ share, color }: MetricCardItemProps): ReactElement {
  return (
    <span
      className={`${metricCardStyles.segment} ${metricCardStyles.color[color]}`}
      style={{ flexGrow: share }}
    />
  );
}

function MetricCardItem({ label, value, color }: MetricCardItemProps): ReactElement {
  return (
    <li className={metricCardStyles.row}>
      <span className={`${metricCardStyles.dot} ${metricCardStyles.color[color]}`} />
      <span className={metricCardStyles.series}>{label}</span>
      <span className={metricCardStyles.seriesValue}>{value}</span>
    </li>
  );
}

/** A card for one metric: a number over time, or a total split into series. */
export function MetricCard(props: MetricCardProps): ReactElement {
  const fade = useId();

  if (props.type === 'breakdown') {
    const items = props.items.slice(0, colors.length);
    return (
      <div className={metricCardStyles.card}>
        <span className={metricCardStyles.label}>{props.label}</span>
        <span className={metricCardStyles.barWrap}>
          <span className={metricCardStyles.bar} aria-hidden>
            {items.map((item, index) => (
              <MetricCardSegment key={index} color={colors[index]!} {...item} />
            ))}
          </span>
        </span>
        <ul className={metricCardStyles.legend}>
          {items.map((item, index) => (
            <MetricCardItem key={index} color={colors[index]!} {...item} />
          ))}
        </ul>
      </div>
    );
  }

  const { points, flat } = trendPoints(props.data, top, range);
  const tone = props.tone ?? 'neutral';

  return (
    <div className={metricCardStyles.card}>
      <span className={metricCardStyles.label}>{props.label}</span>
      <span className={metricCardStyles.valueRow}>
        <span className={metricCardStyles.value}>{props.value}</span>
        {props.change === undefined ? null : (
          <span className={metricCardStyles.change[tone]}>{props.change}</span>
        )}
      </span>
      <span className={metricCardStyles.chartWrap}>
        <svg
          viewBox={`0 0 100 ${height}`}
          preserveAspectRatio="none"
          className={metricCardStyles.chart}
          aria-hidden
        >
          <defs>
            <linearGradient
              id={fade}
              gradientUnits="userSpaceOnUse"
              x1={0}
              y1={0}
              x2={0}
              y2={height}
            >
              <stop offset={0} className={metricCardStyles.fadeFrom} />
              <stop offset={1} className={metricCardStyles.fadeTo} />
            </linearGradient>
          </defs>
          {flat ? (
            <line
              x1={0}
              x2={100}
              y1={top + range}
              y2={top + range}
              vectorEffect="non-scaling-stroke"
              className={metricCardStyles.flat}
            />
          ) : (
            <>
              <polygon points={`0,${height} ${points} 100,${height}`} fill={`url(#${fade})`} />
              <polyline
                points={points}
                vectorEffect="non-scaling-stroke"
                className={metricCardStyles.line}
              />
            </>
          )}
        </svg>
      </span>
    </div>
  );
}
