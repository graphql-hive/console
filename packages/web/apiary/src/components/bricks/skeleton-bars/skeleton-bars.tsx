import type { ReactElement } from 'react';
import { skeletonBarsStyles as styles } from './skeleton-bars.css';

export type SkeletonBar = { width: string; indent?: string };

export type SkeletonBarsProps = {
  /** Names the wait for assistive technology. */
  label: string;
  bars: readonly SkeletonBar[];
  look: 'code' | 'result';
  /** The list's gap and padding, which differ by pane. */
  className: string;
};

/** Placeholder bars in a column while something loads. */
export const SkeletonBars = ({ label, bars, look, className }: SkeletonBarsProps): ReactElement => (
  <div role="status" aria-label={label} className={`${styles.list} ${className}`}>
    {bars.map((bar, index) => (
      <div
        key={index}
        className={styles[look]}
        style={{ width: bar.width, marginInlineStart: bar.indent }}
      />
    ))}
  </div>
);
