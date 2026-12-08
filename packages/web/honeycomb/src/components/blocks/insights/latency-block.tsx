import type { ReactElement } from 'react';
import { SegmentedControl } from '@graphql-hive/honeycomb-primitives';
import { TimeSeries, type TimeSeriesProps } from '../../data/time-series/time-series';
import { BlockMessage } from '../block-message/block-message';
import {
  DataBlock,
  type DataBlockLabels,
  type DataBlockOptions,
  type DataBlockState,
} from '../block/data-block';

export type LatencyView = 'line' | 'histogram' | 'heatmap';

export type LatencyBlockLabels = DataBlockLabels & {
  /** The block's name: "Latency". */
  title: string;
  /** Names the chart control for assistive technology. */
  view: string;
  views: Record<LatencyView, string>;
  /** What each chart shows, in a sentence or two under the head. */
  descriptions: Record<LatencyView, string>;
  /** What `no-data` says: nothing matched the filter in the range. */
  noData: string;
  editFilter: string;
};

export type LatencyBlockProps = DataBlockOptions & {
  /** `no-data` is a range or a filter with no requests in it. */
  state?: DataBlockState | 'no-data';
  view: LatencyView;
  onViewChange: (view: LatencyView) => void;
  /**
   * The chart for the view that is picked. A target that sends no traces gets a heatmap whose
   * cells don't link, with a legend note that says why.
   */
  chart: TimeSeriesProps;
  labels: LatencyBlockLabels;
  /** Opens the filter and the range, from `no-data`. */
  onEditFilter?: () => void;
};

const VIEWS: readonly LatencyView[] = ['line', 'histogram', 'heatmap'];

/** Figma's Block / Insights / Latency over time. */
export function LatencyBlock({
  state = 'populated',
  view,
  onViewChange,
  chart,
  labels,
  onEditFilter,
  variant = 'open',
  ...frame
}: LatencyBlockProps): ReactElement {
  return (
    <DataBlock
      {...frame}
      variant={variant}
      label={labels.title}
      state={state === 'no-data' ? 'populated' : state}
      labels={labels}
      skeleton="chart"
      description={labels.descriptions[view]}
      message={
        state === 'no-data' ? (
          <BlockMessage
            kind="empty"
            icon={false}
            action={onEditFilter ? { label: labels.editFilter, onClick: onEditFilter } : undefined}
          >
            {labels.noData}
          </BlockMessage>
        ) : undefined
      }
      control={
        <SegmentedControl
          aria-label={labels.view}
          size="sm"
          value={view}
          onValueChange={value => onViewChange(value as LatencyView)}
          options={VIEWS.map(value => ({ value, label: labels.views[value] }))}
        />
      }
    >
      <TimeSeries {...chart} height="fill" />
    </DataBlock>
  );
}
