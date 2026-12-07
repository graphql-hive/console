import type { ReactElement, ReactNode } from 'react';
import { barStyles } from './bar.css';
import { barsStyles } from './bars.css';

export type BarEntry = {
  label: ReactNode;
  /** Beside the label in the code font, such as a version. */
  detail?: ReactNode;
  /** The share as text, already formatted: "41%". */
  value: ReactNode;
  /** A line under the label, `stacked` only: what else is counted in this bar. */
  sub?: ReactNode;
  /** The filled part of the bar, from 0 to 1. */
  share: number;
  /** Quiets a row that is not one thing, such as "16 others" or "unknown". */
  muted?: boolean;
};

export type BarsProps = {
  /** `stacked` puts each label over a full-width bar; `inline` is one line with a short bar. */
  layout?: 'stacked' | 'inline';
  items: readonly BarEntry[];
};

type BarProps = { share: number; short?: boolean; muted?: boolean };

function Bar({ share, short = false, muted = false }: BarProps): ReactElement {
  const width = `${Math.min(1, Math.max(0, share)) * 100}%`;
  return (
    <span
      className={`${barStyles.track} ${short ? barsStyles.shortBar : barsStyles.fullBar}`}
      aria-hidden
    >
      <span
        className={muted ? `${barStyles.fill} ${barsStyles.mutedFill}` : barStyles.fill}
        style={{ width }}
      />
    </span>
  );
}

/** Shares of a total, one bar each. */
export function Bars({ layout = 'stacked', items }: BarsProps): ReactElement {
  if (layout === 'inline') {
    return (
      <ul className={barsStyles.list}>
        {items.map((item, index) => (
          <li key={index} className={barsStyles.inline}>
            <span
              className={
                item.muted
                  ? `${barsStyles.inlineLabel} ${barsStyles.mutedLabel}`
                  : barsStyles.inlineLabel
              }
            >
              {item.label}
            </span>
            {item.detail === undefined ? null : (
              <span className={barsStyles.detail}>{item.detail}</span>
            )}
            <span className={barsStyles.leader} />
            <Bar share={item.share} muted={item.muted} short />
            <span className={barsStyles.inlineValue}>{item.value}</span>
          </li>
        ))}
      </ul>
    );
  }

  return (
    <ul className={barsStyles.list}>
      {items.map((item, index) => (
        <li key={index} className={barsStyles.stacked}>
          <span className={barsStyles.top}>
            <span
              className={
                item.muted
                  ? `${barsStyles.stackedLabel} ${barsStyles.mutedLabel}`
                  : barsStyles.stackedLabel
              }
            >
              {item.label}
            </span>
            {item.detail === undefined ? null : (
              <span className={barsStyles.detail}>{item.detail}</span>
            )}
            <span className={barsStyles.spacer} />
            <span className={barsStyles.value}>{item.value}</span>
          </span>
          {item.sub === undefined ? null : <span className={barsStyles.sub}>{item.sub}</span>}
          <Bar share={item.share} muted={item.muted} />
        </li>
      ))}
    </ul>
  );
}
