import type { ReactElement, ReactNode } from 'react';
import { Input, SegmentedControl } from '@graphql-hive/honeycomb-primitives';
import { Field } from '../../forms/field/field';
import { Select, type SelectOption } from '../../forms/select/select';
import { metricAlertsStyles as styles } from './metric-alerts.css';

export type AlertConditionProps = {
  /** How the number is compared: above or below a value, or a rise or fall against the window before. */
  direction: string;
  onDirectionChange: (direction: string) => void;
  directions: readonly { value: string; label: string }[];
  /** The threshold, as typed. */
  value: string;
  onValueChange: (value: string) => void;
  /** What is wrong with the value: "Can't be over 100%." */
  valueError?: ReactNode;
  /** The window the number is read over. */
  window: string;
  onWindowChange: (window: string) => void;
  windows: readonly SelectOption[];
  /** What the window is compared with, for a rise or a fall: "Against the hour before." */
  windowHelp?: ReactNode;
  /** Why the window can't be used: "Needs 14 days of history." */
  windowError?: ReactNode;
  /** How long the number has to stay past the value before the alert fires, as typed. */
  hold: string;
  onHoldChange: (hold: string) => void;
  disabled?: boolean;
  labels: {
    /** Over the directions: "When it". */
    direction: string;
    /** Names the value and its unit: "Value, in ms". */
    value: string;
    /** "Over". */
    window: string;
    /** "For at least". */
    hold: string;
    holdHelp: ReactNode;
  };
};

/**
 * Figma's AlertCondition: when an alert fires. Its `kind` is the unit in `labels.value` and the
 * window's help line, and its `state` is `valueError` and `windowError`.
 */
export function AlertCondition({
  direction,
  onDirectionChange,
  directions,
  value,
  onValueChange,
  valueError,
  window,
  onWindowChange,
  windows,
  windowHelp,
  windowError,
  hold,
  onHoldChange,
  disabled,
  labels,
}: AlertConditionProps): ReactElement {
  return (
    <div className={styles.condition}>
      <Field label={labels.direction}>
        <span className={styles.hug}>
          <SegmentedControl
            aria-label={labels.direction}
            value={direction}
            onValueChange={onDirectionChange}
            options={directions}
            disabled={disabled}
          />
        </span>
      </Field>
      <div className={styles.conditionRow}>
        <Field label={labels.value} error={valueError}>
          <Input
            inputMode="decimal"
            value={value}
            onChange={event => onValueChange(event.currentTarget.value)}
            disabled={disabled}
          />
        </Field>
        <Field label={labels.window} help={windowHelp} error={windowError}>
          <Select
            aria-label={labels.window}
            value={window}
            onValueChange={onWindowChange}
            options={windows}
            invalid={!!windowError}
            disabled={disabled}
          />
        </Field>
        <Field label={labels.hold} help={labels.holdHelp}>
          <Input
            value={hold}
            onChange={event => onHoldChange(event.currentTarget.value)}
            disabled={disabled}
          />
        </Field>
      </div>
    </div>
  );
}
