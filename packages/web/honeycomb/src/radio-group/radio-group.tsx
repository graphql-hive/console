import type { ReactElement, ReactNode } from 'react';
import { Radio as BaseRadio } from '@base-ui/react/radio';
import { RadioGroup as BaseRadioGroup } from '@base-ui/react/radio-group';
import * as styles from './radio-group.css';

export type RadioOption<Value extends string = string> = {
  value: Value;
  /** The option's name. In a card it is the title. */
  label: ReactNode;
  /** A line that says what the option is. Cards only. */
  description?: ReactNode;
  /** More under the description, such as a price or a list. Cards only. */
  content?: ReactNode;
  disabled?: boolean;
};

export type RadioGroupProps<Value extends string = string> = {
  /** Figma's `kind`. `radio` is the bare control with its label; `card` is a whole card that selects. */
  kind?: 'radio' | 'card';
  options: readonly RadioOption<Value>[];
  value: Value | undefined;
  onValueChange: (value: Value) => void;
  /** Options run down the page by default. Cards in a `row` share its width equally. */
  direction?: 'column' | 'row';
  disabled?: boolean;
  /** The field's name in a form. */
  name?: string;
  /** Names the group for assistive technology. Or point at a visible label with `aria-labelledby`. */
  'aria-label'?: string;
  'aria-labelledby'?: string;
};

/** One choice out of several. Arrow keys move the choice; Tab enters and leaves the group. */
export function RadioGroup<Value extends string = string>({
  kind = 'radio',
  options,
  value,
  onValueChange,
  direction = 'column',
  disabled,
  name,
  ...aria
}: RadioGroupProps<Value>): ReactElement {
  return (
    <BaseRadioGroup
      {...aria}
      className={styles.group({ kind, direction })}
      // Base UI reads no value as null.
      value={value ?? null}
      onValueChange={next => onValueChange(next as Value)}
      disabled={disabled}
      name={name}
    >
      {options.map(option => {
        const radio = (
          <BaseRadio.Root value={option.value} disabled={option.disabled} className={styles.radio}>
            <BaseRadio.Indicator keepMounted className={styles.dot} />
          </BaseRadio.Root>
        );
        if (kind === 'radio') {
          return (
            <label key={option.value} className={styles.option}>
              {radio}
              <span className={styles.label}>{option.label}</span>
            </label>
          );
        }
        return (
          <label key={option.value} className={styles.card}>
            <span className={styles.head}>
              {radio}
              <span className={styles.title}>{option.label}</span>
            </span>
            {option.description || option.content ? (
              <span className={styles.content}>
                {option.description ? (
                  <span className={styles.description}>{option.description}</span>
                ) : null}
                {option.content}
              </span>
            ) : null}
          </label>
        );
      })}
    </BaseRadioGroup>
  );
}
