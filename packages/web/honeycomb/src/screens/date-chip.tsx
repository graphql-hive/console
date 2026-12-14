import { useState, type ReactElement } from 'react';
import {
  DateRangeMenu,
  type DateRangeText,
} from '../components/filters/date-range-menu/date-range-menu';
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

/** The date menu on fixtures, for a FilterRow chip or a FilterMenu entry. */
export function FixtureDateMenu({
  value,
  onValueChange,
}: {
  value: DateRangeText;
  onValueChange: (value: DateRangeText) => void;
}): ReactElement {
  const [query, setQuery] = useState('');
  return (
    <DateRangeMenu
      labels={dateRangeMenuLabels}
      value={value}
      onValueChange={onValueChange}
      options={rangesFor(query)}
      search={{
        label: filterRanges,
        placeholder: filterRanges,
        clearLabel,
        value: query,
        onValueChange: setQuery,
      }}
      empty="No range matches. Type a number to pick your own."
      note="Your Pro plan keeps the last 90 days of usage data."
      validate={rangeErrors}
      calendar={{
        labels: dateRangeCalendarLabels,
        min: oldestDay,
        max: today,
        toDay,
        toText: toDateText,
      }}
    />
  );
}

/** The date chip of a page's FilterRow on fixtures: the range in use, and the menu that changes it. */
export function useDateChip(
  range: DateRangeText,
  onRangeChange: (range: DateRangeText) => void,
): FilterChipProps {
  const [open, setOpen] = useState(false);
  return {
    id: 'date',
    name: 'Date range',
    icon: 'calendar-blank',
    value: rangeLabel(range),
    panel: {
      open,
      onOpenChange: setOpen,
      content: (
        <FixtureDateMenu
          value={range}
          onValueChange={next => {
            onRangeChange(next);
            setOpen(false);
          }}
        />
      ),
    },
  };
}
