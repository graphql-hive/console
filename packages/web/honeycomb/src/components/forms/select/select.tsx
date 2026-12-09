import type { ReactElement, ReactNode } from 'react';
import { Icon, Menu } from '@graphql-hive/honeycomb-primitives';
import { inputStyles } from '@graphql-hive/honeycomb-primitives/components/primitives/input/input.css';
import { selectStyles } from './select.css';

export type SelectOption = {
  value: string;
  label: string;
  /** A line under the label that says what the option is, or why it can't be picked. */
  description?: ReactNode;
  disabled?: boolean;
};

export type SelectProps = {
  /** The picked option's value. Without one the field shows `placeholder`. */
  value?: string;
  // Written as a method so a handler that takes a narrower value than `string` still fits.
  onValueChange(value: string): void;
  options: readonly SelectOption[];
  placeholder?: string;
  disabled?: boolean;
  /** Marks the value as wrong. */
  invalid?: boolean;
  /** Names the field for assistive technology. In a Field, repeat the Field's label. */
  'aria-label': string;
};

/**
 * A field that picks one of a few options from a menu as wide as the field: a role, a member. Put
 * it in a Field for its label and help line.
 */
export function Select({
  value,
  onValueChange,
  options,
  placeholder,
  disabled,
  invalid,
  'aria-label': label,
}: SelectProps): ReactElement {
  const picked = options.find(option => option.value === value);

  return (
    <Menu
      trigger={
        <button
          type="button"
          className={`${inputStyles.field({ lines: 'one' })} ${selectStyles.trigger}`}
          aria-label={picked ? `${label}: ${picked.label}` : label}
          disabled={disabled}
        >
          <span
            className={
              picked ? selectStyles.value : `${selectStyles.value} ${selectStyles.placeholder}`
            }
            data-invalid={invalid || undefined}
          >
            {picked ? picked.label : placeholder}
          </span>
          <Icon name="caret-down" />
        </button>
      }
      items={options.map(option => ({
        id: option.value,
        label: option.label,
        subtitle: option.description,
        disabled: option.disabled,
        selected: option.value === value,
        onSelect: () => onValueChange(option.value),
      }))}
    />
  );
}
