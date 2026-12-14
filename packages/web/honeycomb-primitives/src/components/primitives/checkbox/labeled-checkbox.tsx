import type { ReactElement, ReactNode } from 'react';
import { Checkbox } from './checkbox';
import { labeledCheckboxStyles as styles } from './labeled-checkbox.css';

export type LabeledCheckboxProps = {
  /** What ticking it means. The whole line is the click target. */
  label: ReactNode;
  /** Quiet text after the label, such as a channel's kind. */
  detail?: ReactNode;
  checked: boolean;
  onCheckedChange: (checked: boolean) => void;
  /** The label turns secondary and the line stops taking clicks. */
  disabled?: boolean;
  /** `dense` sets the label in the dense body size, for lists in panels and forms. */
  density?: 'default' | 'dense';
};

/** A checkbox with its label beside it. A setting on its own line that takes effect at once is a SettingRow. */
export function LabeledCheckbox({
  label,
  detail,
  checked,
  onCheckedChange,
  disabled = false,
  density = 'default',
}: LabeledCheckboxProps): ReactElement {
  return (
    <label className={styles.label[density]} {...(disabled ? { 'data-disabled': '' } : {})}>
      <Checkbox
        checked={checked}
        disabled={disabled}
        onCheckedChange={next => onCheckedChange(next)}
      />
      {label}
      {detail === undefined ? null : <span className={styles.detail}>{detail}</span>}
    </label>
  );
}

export type CheckboxListOption = {
  value: string;
  label: ReactNode;
  detail?: ReactNode;
};

export type CheckboxListProps = {
  options: readonly CheckboxListOption[];
  /** The values ticked, in the order they were ticked. */
  value: readonly string[];
  onValueChange: (value: string[]) => void;
  disabled?: boolean;
  density?: LabeledCheckboxProps['density'];
  /** Names the list for assistive technology. */
  'aria-label'?: string;
};

/** Several things to tick, one under the other. */
export function CheckboxList({
  options,
  value,
  onValueChange,
  disabled,
  density,
  'aria-label': label,
}: CheckboxListProps): ReactElement {
  return (
    <ul className={styles.list} aria-label={label}>
      {options.map(option => (
        <li key={option.value} className={styles.item}>
          <LabeledCheckbox
            label={option.label}
            detail={option.detail}
            density={density}
            disabled={disabled}
            checked={value.includes(option.value)}
            onCheckedChange={checked =>
              onValueChange(
                checked ? [...value, option.value] : value.filter(entry => entry !== option.value),
              )
            }
          />
        </li>
      ))}
    </ul>
  );
}
