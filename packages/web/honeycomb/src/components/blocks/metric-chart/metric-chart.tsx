import type { ReactElement, ReactNode } from 'react';
import { Status, type StatusProps } from '@graphql-hive/honeycomb-primitives';
import { Stat, type StatProps } from '../../data/stat/stat';
import { metricChartStyles } from './metric-chart.css';

export type MetricChartProps = {
  /** The figure over the chart: the number, how it moved and what that is against. */
  headline?: Pick<StatProps, 'value' | 'change' | 'tone' | 'caption'>;
  /** What stands out right now, at the headline's end: "Alert firing". */
  status?: { tone: NonNullable<StatusProps['tone']>; label: string };
  /** The chart, usually a TimeSeries. */
  children: ReactNode;
};

/** A chart over time with its headline figure, for a block that follows one number. */
export function MetricChart({ headline, status, children }: MetricChartProps): ReactElement {
  return (
    <div className={metricChartStyles.root}>
      {headline || status ? (
        <div className={metricChartStyles.head}>
          {headline ? <Stat {...headline} layout="compare" /> : null}
          {status ? (
            <span className={metricChartStyles.status}>
              <Status tone={status.tone}>{status.label}</Status>
            </span>
          ) : null}
        </div>
      ) : null}
      {children}
    </div>
  );
}
