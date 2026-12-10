import type { ReactElement } from 'react';
import { alertStateBarStyles } from './alert-state-bar.css';

export type AlertState = keyof typeof alertStateBarStyles.segment;

export type AlertStateSegment = {
  state: AlertState;
  /** How long the stretch lasted. The shares are compared with each other, so any unit works. */
  share: number;
};

export type AlertStateBarProps = {
  /** The alert's states over the period, oldest first. */
  segments: readonly AlertStateSegment[];
  /** Says what the bar shows, for assistive technology: "Fired 4 times in the last 7 days". */
  label: string;
  /** `sm` is 8px high, for a table cell. `md` is 16px, for a block of its own. */
  size?: 'sm' | 'md';
};

function AlertStateBarSegment({ state, share }: AlertStateSegment): ReactElement {
  return <span className={alertStateBarStyles.segment[state]} style={{ flexGrow: share }} />;
}

/** Figma's AlertStateBar: when an alert was normal, pending, firing and recovering over a period. */
export function AlertStateBar({ segments, label, size = 'sm' }: AlertStateBarProps): ReactElement {
  return (
    <div
      className={`${alertStateBarStyles.root} ${alertStateBarStyles.size[size]}`}
      role="img"
      aria-label={label}
    >
      {segments.map((segment, index) => (
        <AlertStateBarSegment key={index} {...segment} />
      ))}
    </div>
  );
}
