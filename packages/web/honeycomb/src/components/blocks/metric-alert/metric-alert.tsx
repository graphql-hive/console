import type { ReactElement, ReactNode } from 'react';
import { Status, type StatusProps } from '@graphql-hive/honeycomb-primitives';
import { AlertStateBar, type AlertStateSegment } from '../../data/alert-state-bar/alert-state-bar';
import { metricAlertStyles } from './metric-alert.css';

type Tone = NonNullable<StatusProps['tone']>;

export type MetricAlertProps = {
  /** The alert's state now: "Firing for 14 min". */
  status: { tone: Tone; label: ReactNode };
  /** The alert's states over the period, oldest first, drawn as an `AlertStateBar`. */
  segments: readonly AlertStateSegment[];
  /** Says what the timeline shows, for assistive technology: "Fired twice in the last 7 days". */
  timelineLabel: string;
  /** Where the timeline starts: "7 days ago". */
  start: ReactNode;
  /** Where it ends: "now". */
  end: ReactNode;
};

/** One metric alert: its state now, and a timeline of when it fired over the period. */
export function MetricAlert({
  status,
  segments,
  timelineLabel,
  start,
  end,
}: MetricAlertProps): ReactElement {
  return (
    <div className={metricAlertStyles.root}>
      <Status tone={status.tone}>{status.label}</Status>
      <div className={metricAlertStyles.timeline}>
        <AlertStateBar segments={segments} label={timelineLabel} />
      </div>
      <div className={metricAlertStyles.axis}>
        <span>{start}</span>
        <span>{end}</span>
      </div>
    </div>
  );
}
