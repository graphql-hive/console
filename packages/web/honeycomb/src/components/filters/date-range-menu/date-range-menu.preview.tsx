import { useState, type ReactElement } from 'react';
import { createPreview, defineControls, type NavPath } from 'react-foundry';
import {
  oldestDay,
  rangeErrors,
  rangeLabel,
  rangesFor,
  toDateText,
  toDay,
  today,
} from '../../../fixtures/dates';
import {
  clearLabel,
  dateRangeCalendarLabels,
  dateRangeMenuLabels,
  filterRowLabels,
} from '../../../fixtures/labels';
import { FilterRow } from '../filter-row/filter-row';
import { DateRangeMenu, type DateRangeText } from './date-range-menu';
import { filterPanelPreviewStyles } from '../filter-panel/filter-panel.preview.css';

export const nav: NavPath = 'Filters/DateRangeMenu';

type MenuProps = {
  value: DateRangeText;
  onValueChange: (value: DateRangeText) => void;
  calendar?: boolean;
  note?: boolean;
};

function Menu({ value, onValueChange, calendar = true, note = true }: MenuProps): ReactElement {
  const [query, setQuery] = useState('');
  return (
    <DateRangeMenu
      labels={dateRangeMenuLabels}
      value={value}
      onValueChange={onValueChange}
      options={rangesFor(query)}
      search={{
        label: 'Filter ranges',
        placeholder: 'Filter ranges',
        clearLabel,
        value: query,
        onValueChange: setQuery,
      }}
      empty="No range matches. Type a number to pick your own."
      note={note ? 'Your Pro plan keeps the last 90 days of usage data.' : undefined}
      validate={rangeErrors}
      calendar={
        calendar
          ? {
              labels: dateRangeCalendarLabels,
              min: oldestDay,
              max: today,
              toDay,
              toText: toDateText,
            }
          : undefined
      }
    />
  );
}

function Alone(props: Pick<MenuProps, 'calendar' | 'note'>): ReactElement {
  const [value, setValue] = useState<DateRangeText>({ from: 'now-7d', to: 'now' });
  return (
    <div className={filterPanelPreviewStyles.surface}>
      <Menu value={value} onValueChange={setValue} {...props} />
    </div>
  );
}

export const Playground = createPreview({
  controls: defineControls({
    calendar: { type: 'boolean', default: true },
    note: { type: 'boolean', default: true },
  }),
  render: ({ calendar, note }) => (
    <div className={filterPanelPreviewStyles.page}>
      <Alone calendar={calendar} note={note} />
    </div>
  ),
});

function Chip(): ReactElement {
  const [value, setValue] = useState<DateRangeText>({ from: 'now-7d', to: 'now' });
  const [open, setOpen] = useState(false);
  return (
    <FilterRow
      labels={filterRowLabels}
      filters={[
        {
          id: 'date',
          name: 'Date range',
          icon: 'calendar-blank',
          value: rangeLabel(value),
          panel: {
            open,
            onOpenChange: setOpen,
            content: (
              <Menu
                value={value}
                onValueChange={next => {
                  setValue(next);
                  setOpen(false);
                }}
              />
            ),
          },
        },
      ]}
    />
  );
}

export const InAChip = createPreview(() => (
  <div className={filterPanelPreviewStyles.page}>
    <Chip />
  </div>
));
