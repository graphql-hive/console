import { useId, useRef, useState, type ReactElement, type ReactNode, type RefObject } from 'react';
import { Popover as BasePopover } from '@base-ui/react/popover';
import { space } from '@graphql-hive/design-tokens';
import {
  DateRangeCalendar,
  type DateRangeCalendarProps,
  type DateRangeDays,
} from '../../filters/date-range-calendar/date-range-calendar';
import { Field } from '../../forms/field/field';
import { Button } from '../../primitives/button/button';
import { Input } from '../../primitives/input/input';
import {
  SegmentedControl,
  type SegmentedControlOption,
} from '../../primitives/segmented-control/segmented-control';
import { floatingStyles } from '../../floating/floating/floating.css';
import { menuStyles } from '../../floating/menu/menu.css';
import { auditLogExportStyles as styles } from './audit-log-export.css';

type End = 'from' | 'to';

/** One end of a range, typed in by hand or picked on the calendar. */
export type AuditLogExportDate = {
  /** "From" or "To". */
  label: string;
  /** The date as the person typed it. The host reads it. */
  value: string;
  onValueChange: (value: string) => void;
  placeholder?: string;
  /** What is wrong with it, such as a date after the other end. */
  error?: ReactNode;
};

/** Adds a calendar button to each date field. */
export type AuditLogExportCalendar = Pick<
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

export type AuditLogExportProps = {
  /** "Export audit log". */
  title: ReactNode;
  /** What the file holds: "A CSV of every recorded action in acme." */
  subtitle?: ReactNode;
  /** The time the file covers, as a few presets and usually one that asks for dates. */
  range: {
    /** "Range". */
    label: string;
    value: string;
    onValueChange: (value: string) => void;
    options: readonly SegmentedControlOption[];
  };
  /** The two dates of a custom range. Leave it out while a preset is chosen. */
  dates?: { from: AuditLogExportDate; to: AuditLogExportDate; calendar?: AuditLogExportCalendar };
  /** One quiet line under the fields, such as "We'll also email you the link." */
  hint?: ReactNode;
  labels: {
    /** The button that closes the panel: "Cancel". */
    cancel: string;
    /** The button that starts the export: "Export CSV". */
    submit: string;
  };
  /** Stops a second export, while the first is on its way or a date is missing. */
  disabled?: boolean;
  onCancel: () => void;
  /** Called by the export button and by Enter in a date field. */
  onSubmit: () => void;
};

type DateFieldProps = AuditLogExportDate & {
  field: RefObject<HTMLElement>;
  pick?: { label: string; pressed: boolean; onClick: () => void };
};

function DateField({
  label,
  value,
  onValueChange,
  placeholder,
  error,
  field,
  pick,
}: DateFieldProps) {
  return (
    <div className={styles.date}>
      <Field label={label} error={error}>
        <Input
          ref={field}
          value={value}
          onValueChange={onValueChange}
          placeholder={placeholder}
          trailingAction={pick ? { icon: 'calendar-blank', ...pick } : undefined}
        />
      </Field>
    </div>
  );
}

/**
 * Picks the time an export covers and starts it. It goes in a Popover of `kind="panel"`, opened
 * from the row or the button that offers the export.
 */
export function AuditLogExport({
  title,
  subtitle,
  range,
  dates,
  hint,
  labels,
  disabled,
  onCancel,
  onSubmit,
}: AuditLogExportProps): ReactElement {
  const titleId = useId();
  const [picking, setPicking] = useState<{ end: End; days: DateRangeDays }>();
  const root = useRef<HTMLFormElement>(null);
  const fields = { from: useRef<HTMLElement>(null), to: useRef<HTMLElement>(null) };
  const calendar = dates?.calendar;

  const pick = (end: End) =>
    dates && calendar
      ? {
          label: calendar.pickLabel(dates[end].label),
          pressed: picking?.end === end,
          onClick: () =>
            setPicking(
              picking?.end === end
                ? undefined
                : {
                    end,
                    days: {
                      from: calendar.toDay(dates.from.value),
                      to: calendar.toDay(dates.to.value),
                    },
                  },
            ),
        }
      : undefined;

  return (
    <form
      ref={root}
      className={styles.panel}
      aria-labelledby={titleId}
      onSubmit={event => {
        event.preventDefault();
        if (!disabled) {
          onSubmit();
        }
      }}
    >
      <div className={styles.top}>
        <h2 id={titleId} className={styles.title}>
          {title}
        </h2>
        {subtitle ? <p className={styles.subtitle}>{subtitle}</p> : null}
      </div>
      <div className={menuStyles.divider} />
      <div className={styles.body}>
        <div className={styles.range}>
          <span className={styles.label}>{range.label}</span>
          <SegmentedControl
            size="sm"
            aria-label={range.label}
            value={range.value}
            onValueChange={range.onValueChange}
            options={range.options}
          />
        </div>
        {dates ? (
          <div className={styles.dates}>
            <DateField {...dates.from} field={fields.from} pick={pick('from')} />
            <DateField {...dates.to} field={fields.to} pick={pick('to')} />
          </div>
        ) : null}
        {hint ? <p className={styles.hint}>{hint}</p> : null}
      </div>
      <div className={menuStyles.divider} />
      <div className={styles.actions}>
        <Button size="sm" variant="secondary" onClick={onCancel}>
          {labels.cancel}
        </Button>
        <Button size="sm" type="submit" variant="primary" disabled={disabled}>
          {labels.submit}
        </Button>
      </div>
      {dates && calendar ? (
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
                      dates.from.onValueChange(calendar.toText(days.from, 'from'));
                      dates.to.onValueChange(calendar.toText(days.to, 'to'));
                    }
                  }}
                />
              </BasePopover.Popup>
            </BasePopover.Positioner>
          </BasePopover.Portal>
        </BasePopover.Root>
      ) : null}
    </form>
  );
}
