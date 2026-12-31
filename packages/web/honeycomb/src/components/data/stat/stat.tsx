import type { ReactElement, ReactNode } from 'react';
import { statStyles } from './stat.css';

export type StatTone = 'success' | 'danger' | 'neutral';

export type StatProps = {
  /** What is counted, such as "Requests". Left out when the block's heading already says it. */
  label?: ReactNode;
  /** The number, already formatted: "1.8M". */
  value: ReactNode;
  /** How it moved, with its arrow: "↑ 4.2%". */
  change?: ReactNode;
  /** Colors the change by meaning, not direction: `success` is good, `danger` is bad. */
  tone?: StatTone;
  /** A few plain words under the change, such as "total served". */
  caption?: ReactNode;
  /**
   * `stack` sets the parts one under another. `inline` is a headline: the number, then the caption
   * and the change beside it on one baseline, wrapping when there is no room. `compare` is the
   * same line with the change first, for a caption that says what it is against: "vs last week".
   */
  layout?: 'stack' | 'inline' | 'compare';
  /** `s` is for a value in words, such as a setting: "Safe when unused". */
  size?: 'm' | 's';
};

/** One number with its label under it, then its change and a caption. */
export function Stat({
  label,
  value,
  change,
  tone = 'neutral',
  caption,
  layout = 'stack',
  size = 'm',
}: StatProps): ReactElement {
  const changed =
    change === undefined ? null : <span className={statStyles.change[tone]}>{change}</span>;
  const captioned =
    caption === undefined ? null : <span className={statStyles.caption[size]}>{caption}</span>;

  if (layout !== 'stack') {
    return (
      <div className={statStyles.inline}>
        {label === undefined ? null : <span className={statStyles.label}>{label}</span>}
        <span className={statStyles.value[size]}>{value}</span>
        {layout === 'compare' ? changed : captioned}
        {layout === 'compare' ? captioned : changed}
      </div>
    );
  }

  return (
    <div className={statStyles.stat[size]}>
      <span className={statStyles.value[size]}>{value}</span>
      {label === undefined ? null : <span className={statStyles.label}>{label}</span>}
      {change === undefined && caption === undefined ? null : (
        <span className={statStyles.delta}>
          {changed}
          {captioned}
        </span>
      )}
    </div>
  );
}
