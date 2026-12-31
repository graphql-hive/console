import { useRef, useState, type ReactElement, type ReactNode, type RefObject } from 'react';
import { Field, Input, Popover } from '@graphql-hive/honeycomb-primitives';
import {
  DateRangeCalendar,
  type DateRangeCalendarProps,
  type DateRangeDays,
} from '../date-range-calendar/date-range-calendar';

/** A range as text: dates, or date math such as "now-7d" and "now". */
export type DateRangeText = { from: string; to: string };

type End = keyof DateRangeText;

export type DateRangeFieldsCalendar = Pick<
  DateRangeCalendarProps,
  'labels' | 'min' | 'max' | 'locale'
> & {
  /** Names a field's calendar button: `field => "Pick From on a calendar"`. */
  pickLabel: (field: string) => string;
  /** Reads what is typed in a field as a day, or nothing when it isn't one yet. */
  toDay: (text: string) => Date | undefined;
  /** Writes a picked day into a field. */
  toText: (day: Date, end: End) => string;
};

export type DateRangeFieldsProps = {
  /** "From" and "To". */
  labels: DateRangeText;
  value: DateRangeText;
  /** Called as a field is typed in, and with both ends once a range is picked on the calendar. */
  onValueChange: (value: DateRangeText) => void;
  /** What is wrong with each end, such as a date after the other one. */
  errors?: Partial<Record<End, ReactNode>>;
  /** Adds a calendar button to each field. */
  calendar?: DateRangeFieldsCalendar;
  /** What the calendar opens beside, on its left: the panel the fields sit in. */
  anchor: RefObject<Element | null>;
};

/**
 * The From and To fields of a typed range, with a calendar for each. The fields come with no
 * wrapper, so the host lays them out.
 */
export function DateRangeFields({
  labels,
  value,
  onValueChange,
  errors,
  calendar,
  anchor,
}: DateRangeFieldsProps): ReactElement {
  const [picking, setPicking] = useState<{ end: End; days: DateRangeDays }>();
  const fields = { from: useRef<HTMLInputElement>(null), to: useRef<HTMLInputElement>(null) };

  const field = (end: End) => (
    <Field label={labels[end]} error={errors?.[end]}>
      <Input
        ref={fields[end]}
        value={value[end]}
        onValueChange={text => onValueChange({ ...value, [end]: text })}
        trailingAction={
          calendar
            ? {
                icon: 'calendar-blank',
                label: calendar.pickLabel(labels[end]),
                pressed: picking?.end === end,
                onClick: () =>
                  setPicking(
                    picking?.end === end
                      ? undefined
                      : {
                          end,
                          days: { from: calendar.toDay(value.from), to: calendar.toDay(value.to) },
                        },
                  ),
              }
            : undefined
        }
      />
    </Field>
  );

  return (
    <>
      {field('from')}
      {field('to')}
      {calendar ? (
        <Popover
          kind="panel"
          label={calendar.labels.calendar}
          side="left"
          anchor={anchor}
          open={picking !== undefined}
          onOpenChange={open => (open ? undefined : setPicking(undefined))}
          finalFocus={picking ? fields[picking.end] : undefined}
        >
          <DateRangeCalendar
            labels={calendar.labels}
            min={calendar.min}
            max={calendar.max}
            locale={calendar.locale}
            value={picking?.days ?? {}}
            onValueChange={days => {
              setPicking(picking ? { ...picking, days } : undefined);
              if (days.from && days.to) {
                onValueChange({
                  from: calendar.toText(days.from, 'from'),
                  to: calendar.toText(days.to, 'to'),
                });
              }
            }}
          />
        </Popover>
      ) : null}
    </>
  );
}
