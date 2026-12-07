import type { ReactElement, ReactNode } from 'react';
import { DropdownButton, type DropdownButtonProps } from '../dropdown-button/dropdown-button';
import type { MenuItems } from '../menu/menu';
import { Stat, type StatProps } from '../stat/stat';
import { planUsageStyles } from './plan-usage.css';

export type PlanUsageRange = {
  /** The range in use, such as "This month". */
  label: ReactNode;
  /** The ranges to pick from. */
  items: MenuItems;
  /** `inset` when the block is a white surface, where a `raised` button would disappear. */
  variant?: DropdownButtonProps['variant'];
};

export type PlanUsageProps = Pick<StatProps, 'value' | 'caption' | 'change' | 'tone'> & {
  /** `m` has the range and the chart. `s` is the headline alone, for a narrow block. */
  size?: 'm' | 's';
  /** The range the numbers cover, as a menu over the headline. */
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
          <DropdownButton
            size="sm"
            icon="calendar-blank"
            variant={range.variant}
            items={range.items}
          >
            {range.label}
          </DropdownButton>
        </div>
      ) : null}
      <Stat {...headline} layout="inline" />
      {size === 'm' ? children : null}
    </div>
  );
}
