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

type BarsItemProps = BarEntry & { layout: NonNullable<BarsProps['layout']> };

function BarsItem({
  layout,
  label,
  detail,
  value,
  sub,
  share,
  muted,
}: BarsItemProps): ReactElement {
  if (layout === 'inline') {
    return (
      <li className={barsStyles.inline}>
        <span
          className={
            muted ? `${barsStyles.inlineLabel} ${barsStyles.mutedLabel}` : barsStyles.inlineLabel
          }
        >
          {label}
        </span>
        {detail === undefined ? null : <span className={barsStyles.detail}>{detail}</span>}
        <span className={barsStyles.leader} />
        <Bar share={share} muted={muted} short />
        <span className={barsStyles.inlineValue}>{value}</span>
      </li>
    );
  }

  return (
    <li className={barsStyles.stacked}>
      <span className={barsStyles.top}>
        <span
          className={
            muted ? `${barsStyles.stackedLabel} ${barsStyles.mutedLabel}` : barsStyles.stackedLabel
          }
        >
          {label}
        </span>
        {detail === undefined ? null : <span className={barsStyles.detail}>{detail}</span>}
        <span className={barsStyles.spacer} />
        <span className={barsStyles.value}>{value}</span>
      </span>
      {sub === undefined ? null : <span className={barsStyles.sub}>{sub}</span>}
      <Bar share={share} muted={muted} />
    </li>
  );
}

/** Shares of a total, one bar each. */
export function Bars({ layout = 'stacked', items }: BarsProps): ReactElement {
  return (
    <ul className={barsStyles.list}>
      {items.map((item, index) => (
        <BarsItem key={index} layout={layout} {...item} />
      ))}
    </ul>
  );
}
