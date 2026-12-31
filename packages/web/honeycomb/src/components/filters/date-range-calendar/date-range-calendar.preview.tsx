import { useState, type ReactElement } from 'react';
import { createPreview, defineControls, type NavPath } from 'react-foundry';
import { oldestDay, today } from '../../../fixtures/dates';
import { dateRangeCalendarLabels } from '../../../fixtures/labels';
import { DateRangeCalendar, type DateRangeDays } from './date-range-calendar';
import { filterPanelPreviewStyles } from '../filter-panel/filter-panel.preview.css';

export const nav: NavPath = 'Filters/DateRangeCalendar';

const daysAgo = (count: number) =>
  new Date(today.getFullYear(), today.getMonth(), today.getDate() - count);

function Calendar({ limits, empty }: { limits: boolean; empty: boolean }): ReactElement {
  const [value, setValue] = useState<DateRangeDays>(
    empty ? {} : { from: daysAgo(7), to: daysAgo(1) },
  );
  return (
    <div className={filterPanelPreviewStyles.surface}>
      <DateRangeCalendar
        labels={dateRangeCalendarLabels}
        value={value}
        onValueChange={setValue}
        min={limits ? oldestDay : undefined}
        max={limits ? today : undefined}
      />
    </div>
  );
}

export const Playground = createPreview({
  controls: defineControls({
    limits: { type: 'boolean', default: true },
    empty: { type: 'boolean', default: false },
  }),
  render: ({ limits, empty }) => (
    <div className={filterPanelPreviewStyles.page}>
      <Calendar key={`${limits}${empty}`} limits={limits} empty={empty} />
    </div>
  ),
});
