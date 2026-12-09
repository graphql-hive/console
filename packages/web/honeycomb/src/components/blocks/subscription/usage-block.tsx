import type { ReactElement, ReactNode } from 'react';
import { SegmentedControl } from '@graphql-hive/honeycomb-primitives';
import { TimeSeries, type TimeSeriesProps } from '../../data/time-series/time-series';
import { BlockMessage } from '../block-message/block-message';
import {
  DataBlock,
  type DataBlockLabels,
  type DataBlockOptions,
  type DataBlockState,
} from '../block/data-block';
import { PlanUsage, type PlanUsageProps } from '../plan-usage/plan-usage';

export type UsageBlockView = 'month' | 'months';

export type UsageBlockLabels = DataBlockLabels & {
  /** The block's name in each view: "Usage this month", "Usage by month". */
  titles: Record<UsageBlockView, string>;
  /** The segments that switch the view: "This month", "By month". */
  views: Record<UsageBlockView, string>;
  /** Names the segments for assistive technology: "Usage view". */
  view: string;
};

export type UsageBlockProps = DataBlockOptions & {
  state?: DataBlockState;
  view: UsageBlockView;
  onViewChange: (view: UsageBlockView) => void;
  /** The dates the view covers, at the end of the head: "1 to 30 Nov 2026". */
  range?: ReactNode;
  /** This month's headline: how much of the plan is used and where it is heading. */
  headline?: Pick<PlanUsageProps, 'value' | 'caption' | 'change' | 'tone'>;
  /** The chart of the view: the month's days against the limit, or one bar a month. */
  chart?: TimeSeriesProps;
  /** Stands in for the chart, such as a first month with no earlier ones to show. */
  note?: ReactNode;
  labels: UsageBlockLabels;
};

/**
 * Figma's Usage block: this month's operations against the plan, or one bar per month. It is one
 * block in one place, so its name follows the view.
 */
export function UsageBlock({
  state = 'populated',
  view,
  onViewChange,
  range,
  headline,
  chart,
  note,
  labels,
  variant = 'open',
  ...options
}: UsageBlockProps): ReactElement {
  return (
    <DataBlock
      {...options}
      variant={variant}
      label={labels.titles[view]}
      meta={range}
      control={
        <SegmentedControl
          size="sm"
          aria-label={labels.view}
          value={view}
          onValueChange={next => onViewChange(next as UsageBlockView)}
          options={[
            { value: 'month', label: labels.views.month },
            { value: 'months', label: labels.views.months },
          ]}
        />
      }
      state={state}
      labels={labels}
      skeleton={view === 'month' ? 'stat' : 'chart'}
      message={note ? <BlockMessage kind="empty">{note}</BlockMessage> : undefined}
    >
      {view === 'month' && headline ? (
        <PlanUsage {...headline}>{chart ? <TimeSeries {...chart} /> : null}</PlanUsage>
      ) : chart ? (
        <TimeSeries {...chart} />
      ) : null}
    </DataBlock>
  );
}
