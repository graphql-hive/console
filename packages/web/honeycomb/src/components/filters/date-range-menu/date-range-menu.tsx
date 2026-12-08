import { useRef, useState, type ReactElement, type ReactNode } from 'react';
import { Popover as BasePopover } from '@base-ui/react/popover';
import { space } from '@graphql-hive/design-tokens';
import { Field } from '../../forms/field/field';
import { Button } from '../../primitives/button/button';
import { Input } from '../../primitives/input/input';
import {
  DateRangeCalendar,
  type DateRangeCalendarProps,
  type DateRangeDays,
} from '../date-range-calendar/date-range-calendar';
import { FilterPanel, type FilterPanelSearch } from '../filter-panel/filter-panel';
import { floatingStyles } from '../../floating/floating/floating.css';
import { dateRangeMenuStyles as styles } from './date-range-menu.css';

/** A range as text: dates, or date math such as "now-7d" and "now". */
export type DateRangeText = { from: string; to: string };

export type DateRangeOption = DateRangeText & {
  label: string;
  /** For a range older than the plan keeps. */
  disabled?: boolean;
};

export type DateRangeMenuLabels = {
  /** Over the two fields: "Custom range". */
  title: string;
  from: string;
  to: string;
  apply: string;
  /** Names a field's calendar button: `field => "Pick From on a calendar"`. */
  pickOnCalendar: (field: string) => string;
  /** Names the list of ready-made ranges for assistive technology. */
  ranges: string;
};

type End = keyof DateRangeText;

export type DateRangeMenuCalendar = Pick<
  DateRangeCalendarProps,
  'labels' | 'min' | 'max' | 'locale'
> & {
  /** Reads what is typed in a field as a day, or nothing when it isn't one yet. */
  toDay: (text: string) => Date | undefined;
  /** Writes a picked day into a field. */
  toText: (day: Date, end: End) => string;
};

export type DateRangeMenuProps = {
  labels: DateRangeMenuLabels;
  /** The range in use. In the app it lives in the URL. */
  value: DateRangeText;
  /** Called with a ready-made range when it is picked, or with the typed one on Apply. */
  onValueChange: (value: DateRangeText) => void;
  /** The ready-made ranges. */
  options: readonly DateRangeOption[];
  /** Filters the ranges. Pass its `value` to offer ranges made from what is typed, such as a number. */
  search?: FilterPanelSearch;
  /** Shown in place of the ranges when nothing matches. */
  empty: ReactNode;
  /** Under Apply: how far back the plan keeps data. */
  note?: ReactNode;
  /** Says what is wrong with a typed range. Apply stays off while it returns anything. */
  validate?: (value: DateRangeText) => Partial<Record<End, ReactNode>> | undefined;
  /** Adds a calendar button to each field. */
  calendar?: DateRangeMenuCalendar;
};

const same = (a: DateRangeText, b: DateRangeText) => a.from === b.from && a.to === b.to;

/**
 * What the date chip opens: a typed range on one side, ready-made ranges on the other. It holds no
 * surface of its own: it goes in a FilterRow chip's `panel`.
 */
export function DateRangeMenu({
  labels,
  value,
  onValueChange,
  options,
  search,
  empty,
  note,
  validate,
  calendar,
}: DateRangeMenuProps): ReactElement {
  const [draft, setDraft] = useState(value);
  const [applied, setApplied] = useState(value);
  if (!same(applied, value)) {
    setApplied(value);
    setDraft(value);
  }
  const [picking, setPicking] = useState<{ end: End; days: DateRangeDays }>();
  const root = useRef<HTMLDivElement>(null);
  const fields = { from: useRef<HTMLElement>(null), to: useRef<HTMLElement>(null) };

  const errors = same(draft, value) ? undefined : validate?.(draft);
  const wrong = !!errors && Object.values(errors).some(Boolean);
  const current = options.findIndex(option => same(option, value));

  const field = (end: End) => (
    <Field label={labels[end]} error={errors?.[end]}>
      <Input
        ref={fields[end]}
        value={draft[end]}
        onChange={event => setDraft({ ...draft, [end]: event.target.value })}
        trailingAction={
          calendar
            ? {
                icon: 'calendar-blank',
                label: labels.pickOnCalendar(labels[end]),
                pressed: picking?.end === end,
                onClick: () =>
                  setPicking(
                    picking?.end === end
                      ? undefined
                      : {
                          end,
                          days: { from: calendar.toDay(draft.from), to: calendar.toDay(draft.to) },
                        },
                  ),
              }
            : undefined
        }
      />
    </Field>
  );

  return (
    <div ref={root} className={styles.panel}>
      <form
        className={styles.custom}
        onSubmit={event => {
          event.preventDefault();
          if (!wrong && !same(draft, value)) {
            onValueChange(draft);
          }
        }}
      >
        <span className={styles.title}>{labels.title}</span>
        {field('from')}
        {field('to')}
        <Button type="submit" variant="primary" size="sm" disabled={wrong || same(draft, value)}>
          {labels.apply}
        </Button>
        {note ? <p className={styles.note}>{note}</p> : null}
      </form>
      <div className={styles.ranges}>
        <FilterPanel
          kind="single"
          label={labels.ranges}
          options={options.map((option, index) => ({
            value: String(index),
            label: option.label,
            disabled: option.disabled,
          }))}
          search={search}
          empty={empty}
          value={current === -1 ? '' : String(current)}
          onValueChange={index => {
            const option = options[Number(index)];
            if (option) {
              onValueChange({ from: option.from, to: option.to });
            }
          }}
        />
      </div>
      {calendar ? (
        <BasePopover.Root
          open={picking !== undefined}
          onOpenChange={open => (open ? undefined : setPicking(undefined))}
        >
          <BasePopover.Portal>
            <BasePopover.Positioner
              anchor={root}
              side="left"
              align="start"
              sideOffset={space[1.5]}
              className={floatingStyles.positioner}
            >
              <BasePopover.Popup
                aria-label={calendar.labels.calendar}
                className={floatingStyles.floating({ kind: 'panel' })}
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
                      setDraft({
                        from: calendar.toText(days.from, 'from'),
                        to: calendar.toText(days.to, 'to'),
                      });
                    }
                  }}
                />
              </BasePopover.Popup>
            </BasePopover.Positioner>
          </BasePopover.Portal>
        </BasePopover.Root>
      ) : null}
    </div>
  );
}
