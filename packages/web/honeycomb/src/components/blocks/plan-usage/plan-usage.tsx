import type { ReactElement, ReactNode } from 'react';
import { Stat, type StatProps } from '../../data/stat/stat';
import { FilterChip, type FilterPopover } from '../../filters/filter-row/filter-row';
import { planUsageStyles } from './plan-usage.css';

export type PlanUsageRange = {
  /** Names the chip for assistive technology and in its tooltip: "Range". */
  name: string;
  /** The range in use, such as "This month". */
  value: ReactNode;
  /** What the chip opens to pick another range, such as a FilterMenu or a DateRangeMenu. */
  panel: FilterPopover;
};

export type PlanUsageProps = Pick<StatProps, 'value' | 'caption' | 'change' | 'tone'> & {
  /** `m` has the range and the chart. `s` is the headline alone, for a narrow block. */
  size?: 'm' | 's';
  /** The range the numbers cover, as a date chip over the headline. */
  range?: PlanUsageRange;
  /** The chart of the range, usually a TimeSeries with the plan's limit as its threshold. */
  children?: ReactNode;
};

/** How much of the plan is used: a headline number, what it is out of and where it is heading. */
export function PlanUsage({
  size = 'm',
  range,
  children,
  ...headline
}: PlanUsageProps): ReactElement {
  return (
    <div className={planUsageStyles.root}>
      {size === 'm' && range ? (
        <div className={planUsageStyles.range}>
          <FilterChip chip={{ ...range, icon: 'calendar-blank' }} />
        </div>
      ) : null}
      <Stat {...headline} layout="inline" />
      {size === 'm' ? children : null}
    </div>
  );
}
