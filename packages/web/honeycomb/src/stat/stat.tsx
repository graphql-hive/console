import type { ReactElement, ReactNode } from 'react';
import { statStyles } from './stat.css';

export type StatTone = 'success' | 'danger' | 'neutral';

export type StatProps = {
  /** What is counted, such as "Requests". */
  label: ReactNode;
  /** The number, already formatted: "1.8M". */
  value: ReactNode;
  /** How it moved, with its arrow: "↑ 4.2%". */
  change?: ReactNode;
  /** Colors the change by meaning, not direction: `success` is good, `danger` is bad. */
  tone?: StatTone;
  /** A few plain words under the change, such as "total served". */
  caption?: ReactNode;
};

/** One number with its change and a caption. */
export function Stat({ label, value, change, tone = 'neutral', caption }: StatProps): ReactElement {
  return (
    <div className={statStyles.stat}>
      <span className={statStyles.label}>{label}</span>
      <span className={statStyles.value}>{value}</span>
      {change === undefined && caption === undefined ? null : (
        <span className={statStyles.delta}>
          {change === undefined ? null : <span className={statStyles.change[tone]}>{change}</span>}
          {caption === undefined ? null : <span className={statStyles.caption}>{caption}</span>}
        </span>
      )}
    </div>
  );
}
