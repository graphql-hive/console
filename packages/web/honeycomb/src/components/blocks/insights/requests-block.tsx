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
import { insightsBlockStyles } from './insights-block.css';

export type RequestsUnit = 'requests' | 'minute';
export type RequestsView = 'line' | 'bars';

export type RequestsBlockLabels = DataBlockLabels & {
  /** The block's name: "Requests over time", or "Activity" on a client's page. */
  title: string;
  /** Names the count control for assistive technology. */
  unit: string;
  units: Record<RequestsUnit, string>;
  /** Names the chart control for assistive technology. */
  view: string;
  views: Record<RequestsView, string>;
  /** What `no-data` says: nothing matched the filter in the range. */
  noData: string;
  editFilter: string;
};

export type RequestsBlockProps = DataBlockOptions & {
  /** `no-data` is a range or a filter with no requests in it. */
  state?: DataBlockState | 'no-data';
  unit: RequestsUnit;
  onUnitChange: (unit: RequestsUnit) => void;
  view: RequestsView;
  /** Without it the block has no chart switch, as Activity on a client's page. */
  onViewChange?: (view: RequestsView) => void;
  /** The chart for the unit and the view that are picked. */
  chart: TimeSeriesProps;
  labels: RequestsBlockLabels;
  /** Opens the filter and the range, from `no-data`. */
  onEditFilter?: () => void;
};

const UNITS: readonly RequestsUnit[] = ['requests', 'minute'];
const VIEWS: readonly RequestsView[] = ['line', 'bars'];

/** Figma's Block / Insights / Requests over time, and Activity on a client's page. */
export function RequestsBlock({
  state = 'populated',
  unit,
  onUnitChange,
  view,
  onViewChange,
  chart,
  labels,
  onEditFilter,
  variant = 'panel',
  ...frame
}: RequestsBlockProps): ReactElement {
  return (
    <DataBlock
      {...frame}
      variant={variant}
      label={labels.title}
      state={state === 'no-data' ? 'populated' : state}
      labels={labels}
      skeleton="chart"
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
        <div className={insightsBlockStyles.controls}>
          <SegmentedControl
            aria-label={labels.unit}
            size="sm"
            value={unit}
            onValueChange={value => onUnitChange(value as RequestsUnit)}
            options={UNITS.map(value => ({ value, label: labels.units[value] }))}
          />
          {onViewChange ? (
            <SegmentedControl
              aria-label={labels.view}
              size="sm"
              value={view}
              onValueChange={value => onViewChange(value as RequestsView)}
              options={VIEWS.map(value => ({ value, label: labels.views[value] }))}
            />
          ) : null}
        </div>
      }
    >
      <TimeSeries {...chart} />
    </DataBlock>
  );
}
