import type { ReactElement, ReactNode } from 'react';
import { Status, type StatusProps } from '@graphql-hive/honeycomb-primitives';
import { metricAlertStyles } from './metric-alert.css';

type Tone = NonNullable<StatusProps['tone']>;

export type MetricAlertSegment = {
  /** The alert's state over this stretch: `success` while normal, `danger` while firing. */
  tone: Tone;
  /** How long the stretch lasted. The shares are compared with each other, so any unit works. */
  share: number;
};

export type MetricAlertProps = {
  /** The alert's state now: "Firing for 14 min". */
  status: { tone: Tone; label: ReactNode };
  /** The alert's states over the period, oldest first. */
  segments: readonly MetricAlertSegment[];
  /** Says what the timeline shows, for assistive technology: "Fired twice in the last 7 days". */
  timelineLabel: string;
  /** Where the timeline starts: "7 days ago". */
  start: ReactNode;
  /** Where it ends: "now". */
  end: ReactNode;
};

function MetricAlertSegmentItem({ tone, share }: MetricAlertSegment): ReactElement {
  return <span className={metricAlertStyles.segment[tone]} style={{ flexGrow: share }} />;
}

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
      <div className={metricAlertStyles.timeline} role="img" aria-label={timelineLabel}>
        {segments.map((segment, index) => (
          <MetricAlertSegmentItem key={index} {...segment} />
        ))}
      </div>
      <div className={metricAlertStyles.axis}>
        <span>{start}</span>
        <span>{end}</span>
      </div>
    </div>
  );
}
