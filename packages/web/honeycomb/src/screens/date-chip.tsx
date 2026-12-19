import { useState, type ReactElement } from 'react';
import {
  DateRangeMenu,
  type DateRangeText,
} from '../components/filters/date-range-menu/date-range-menu';
import type { FilterMenuFilterEntry } from '../components/filters/filter-menu/filter-menu';
import type { FilterChipProps } from '../components/filters/filter-row/filter-row';
import {
  oldestDay,
  rangeErrors,
  rangeLabel,
  rangesFor,
  toDateText,
  toDay,
  today,
} from '../fixtures/dates';
import { clearLabel, dateRangeCalendarLabels, dateRangeMenuLabels } from '../fixtures/labels';

const filterRanges = 'Filter ranges';
const dateRange = 'Date range';
const dayLength = 24 * 60 * 60 * 1000;

/** How far back a plan keeps data, when it isn't the 90 days the fixtures draw. */
export type DateRetention = { days: number; note: string; now: Date };

/** The date menu on fixtures, for a FilterRow chip or a FilterMenu entry. */
export function FixtureDateMenu({
  value,
  onValueChange,
  retention,
}: {
  value: DateRangeText;
  onValueChange: (value: DateRangeText) => void;
  retention?: DateRetention;
}): ReactElement {
  const [query, setQuery] = useState('');
  const now = retention?.now ?? today;
  const oldest = retention ? new Date(now.getTime() - retention.days * dayLength) : oldestDay;
  return (
    <DateRangeMenu
      labels={dateRangeMenuLabels}
      value={value}
      onValueChange={onValueChange}
      options={rangesFor(query, retention?.days)}
      search={{
        label: filterRanges,
        placeholder: filterRanges,
        clearLabel,
        value: query,
        onValueChange: setQuery,
      }}
      empty="No range matches. Type a number to pick your own."
      note={retention?.note ?? 'Your Pro plan keeps the last 90 days of usage data.'}
      validate={range => rangeErrors(range, oldest, now)}
      calendar={{
        labels: dateRangeCalendarLabels,
        min: oldest,
        max: now,
        toDay: text => toDay(text, now),
        toText: toDateText,
      }}
    />
  );
}

/**
 * A page's date range on fixtures: the chip in its FilterRow, and the same range as the first entry
 * of its Filter menu. The chip is there from the start because every page needs a range; the menu
 * still lists it with the other filters.
 */
export function useDateFilter(
  range: DateRangeText,
  onRangeChange: (range: DateRangeText) => void,
  retention?: DateRetention,
): { chip: FilterChipProps; entry: FilterMenuFilterEntry } {
  const [open, setOpen] = useState(false);
  const menu = (
    <FixtureDateMenu
      value={range}
      retention={retention}
      onValueChange={next => {
        onRangeChange(next);
        setOpen(false);
      }}
    />
  );
  return {
    chip: {
      id: 'date',
      name: dateRange,
      icon: 'calendar-blank',
      value: rangeLabel(range),
      panel: { open, onOpenChange: setOpen, content: menu },
    },
    entry: {
      id: 'date',
      label: dateRange,
      icon: 'calendar-blank',
      panel: menu,
    },
  };
}
