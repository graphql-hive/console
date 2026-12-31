import type { ReactElement } from 'react';
import { DayPicker, type DayPickerProps } from 'react-day-picker';
import { Icon } from '@graphql-hive/honeycomb-primitives';
import { dateRangeCalendarStyles as styles } from './date-range-calendar.css';

export type DateRangeCalendarLabels = {
  /** Names the calendar for assistive technology: "Date range". */
  calendar: string;
  previous: string;
  next: string;
};

export type DateRangeDays = { from?: Date; to?: Date };

export type DateRangeCalendarProps = {
  labels: DateRangeCalendarLabels;
  /** The picked days. One end alone is a range being picked. */
  value: DateRangeDays;
  onValueChange: (value: DateRangeDays) => void;
  /** The first day that can be picked, such as the oldest day the plan keeps. */
  min?: Date;
  /** The last day that can be picked, such as today. */
  max?: Date;
  /** The first of the two months shown. Leave it out to let the calendar keep it. */
  month?: Date;
  onMonthChange?: (month: Date) => void;
  /** The wording of months and weekdays, and the day a week starts on. English by default. */
  locale?: DayPickerProps['locale'];
};

const previousMonth = (date: Date) => new Date(date.getFullYear(), date.getMonth() - 1, 1);

// Defined once: a component made during render is a new one each time, so it would be taken
// down and put back on every render of the calendar.
const COMPONENTS: DayPickerProps['components'] = {
  Chevron: ({ orientation }) => (
    <Icon name={orientation === 'left' ? 'caret-left' : 'caret-right'} />
  ),
};

/** Two months to pick one range of days from. It holds no surface of its own: it goes in a popover. */
export function DateRangeCalendar({
  labels,
  value,
  onValueChange,
  min,
  max,
  month,
  onMonthChange,
  locale,
}: DateRangeCalendarProps): ReactElement {
  return (
    <DayPicker
      mode="range"
      numberOfMonths={2}
      aria-label={labels.calendar}
      locale={locale}
      selected={{ from: value.from, to: value.to }}
      onSelect={range => onValueChange({ from: range?.from, to: range?.to })}
      month={month}
      onMonthChange={onMonthChange}
      // The range's end, or the last day there is, sits in the second month.
      defaultMonth={previousMonth(value.to ?? value.from ?? max ?? new Date())}
      startMonth={min}
      endMonth={max}
      disabled={[...(min ? [{ before: min }] : []), ...(max ? [{ after: max }] : [])]}
      labels={{ labelPrevious: () => labels.previous, labelNext: () => labels.next }}
      components={COMPONENTS}
      classNames={{
        root: styles.root,
        months: styles.months,
        month: styles.month,
        month_caption: styles.caption,
        caption_label: styles.captionLabel,
        nav: styles.nav,
        button_previous: styles.navButton,
        button_next: styles.navButton,
        month_grid: styles.grid,
        weekday: styles.weekday,
        day: styles.day,
        day_button: styles.dayButton,
        selected: styles.selected,
        range_start: styles.end,
        range_end: styles.end,
        range_middle: styles.middle,
        disabled: styles.disabled,
        hidden: styles.hidden,
      }}
    />
  );
}
