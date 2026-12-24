import { useRef, useState, type ReactElement } from 'react';
import { createPreview, defineControls, type NavPath } from 'react-foundry';
import { oldestDay, rangeErrors, toDateText, toDay, today } from '../../../fixtures/dates';
import { dateRangeCalendarLabels } from '../../../fixtures/labels';
import { DateRangeFields, type DateRangeText } from './date-range-fields';
import { filterPanelPreviewStyles } from '../filter-panel/filter-panel.preview.css';
import { dateRangeFieldsPreviewStyles as styles } from './date-range-fields.preview.css';

export const nav: NavPath = 'Filters/DateRangeFields';

function Held({ calendar }: { calendar: boolean }): ReactElement {
  const [value, setValue] = useState<DateRangeText>({ from: 'now-7d', to: 'now' });
  const panel = useRef<HTMLDivElement>(null);
  return (
    <div ref={panel} className={`${filterPanelPreviewStyles.surface} ${styles.panel}`}>
      <DateRangeFields
        labels={{ from: 'From', to: 'To' }}
        value={value}
        onValueChange={setValue}
        errors={rangeErrors(value)}
        calendar={
          calendar
            ? {
                labels: dateRangeCalendarLabels,
                min: oldestDay,
                max: today,
                pickLabel: field => `Pick ${field} on a calendar`,
                toDay,
                toText: toDateText,
              }
            : undefined
        }
        anchor={panel}
      />
    </div>
  );
}

/**
 * The From and To fields of DateRangeMenu and AuditLogExport. Each calendar button opens the
 * calendar to the left of the panel; a picked range fills both fields.
 */
export const Playground = createPreview({
  controls: defineControls({
    calendar: { type: 'boolean', default: true },
  }),
  render: values => (
    <div className={`${filterPanelPreviewStyles.page} ${styles.page}`}>
      <Held key={String(values.calendar)} {...values} />
    </div>
  ),
});
