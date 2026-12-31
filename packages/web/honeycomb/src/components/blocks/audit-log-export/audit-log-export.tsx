import { useId, useRef, type ReactElement, type ReactNode } from 'react';
import {
  ChoiceField,
  FormActions,
  Grid,
  type SegmentedControlOption,
} from '@graphql-hive/honeycomb-primitives';
import { menuStyles } from '@graphql-hive/honeycomb-primitives/components/floating/menu/menu.css';
import {
  DateRangeFields,
  type DateRangeFieldsCalendar,
} from '../../filters/date-range-fields/date-range-fields';
import { auditLogExportStyles as styles } from './audit-log-export.css';

/** One end of a range, typed in by hand or picked on the calendar. */
export type AuditLogExportDate = {
  /** "From" or "To". */
  label: string;
  /** The date as the person typed it. The host reads it. */
  value: string;
  onValueChange: (value: string) => void;
  /** What is wrong with it, such as a date after the other end. */
  error?: ReactNode;
};

/** Adds a calendar button to each date field. */
export type AuditLogExportCalendar = DateRangeFieldsCalendar;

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
  const root = useRef<HTMLFormElement>(null);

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
        <ChoiceField size="sm" {...range} />
        {dates ? (
          <Grid columns={2} gap={3} align="start">
            <DateRangeFields
              labels={{ from: dates.from.label, to: dates.to.label }}
              value={{ from: dates.from.value, to: dates.to.value }}
              onValueChange={next => {
                if (next.from !== dates.from.value) {
                  dates.from.onValueChange(next.from);
                }
                if (next.to !== dates.to.value) {
                  dates.to.onValueChange(next.to);
                }
              }}
              errors={{ from: dates.from.error, to: dates.to.error }}
              calendar={dates.calendar}
              anchor={root}
            />
          </Grid>
        ) : null}
        {hint ? <p className={styles.hint}>{hint}</p> : null}
      </div>
      <div className={menuStyles.divider} />
      <div className={styles.actions}>
        <FormActions
          size="sm"
          actions={[
            { label: labels.cancel, variant: 'secondary', onClick: onCancel },
            { label: labels.submit, submit: true, disabled },
          ]}
        />
      </div>
    </form>
  );
}
