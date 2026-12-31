import { forwardRef, type ReactNode } from 'react';
import { Menu } from '../../floating/menu/menu';
import { Icon } from '../../foundations/icon/icon';
import { useFieldMessage } from '../field/field-message';
import { inputStyles } from '../input/input.css';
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
  /** `sm` is 24 high with smaller options, for a dense row beside small inputs. */
  size?: 'md' | 'sm';
  /** Shows the picked value in the code font, for a value that is code. */
  code?: boolean;
  /** Marks the value as wrong. */
  invalid?: boolean;
  /** Names the field for assistive technology. In a Field, repeat the Field's label. */
  'aria-label': string;
};

/**
 * A field that picks one of a few options from a menu as wide as the field: a role, a member. Put
 * it in a Field for its label and help line. Its ref is the button that opens the menu.
 */
export const Select = forwardRef<HTMLButtonElement, SelectProps>(function Select(
  {
    value,
    onValueChange,
    options,
    placeholder,
    disabled,
    size = 'md',
    code = false,
    invalid,
    'aria-label': label,
  },
  ref,
) {
  const message = useFieldMessage(invalid);
  const picked = options.find(option => option.value === value);
  const text = code ? selectStyles.code[size] : size === 'sm' ? selectStyles.small : '';

  return (
    <Menu
      size={size}
      trigger={
        <button
          ref={ref}
          type="button"
          className={`${inputStyles.field({ lines: 'one', size })} ${selectStyles.trigger}`}
          aria-label={picked ? `${label}: ${picked.label}` : label}
          {...message}
          disabled={disabled}
        >
          <span
            className={`${selectStyles.value} ${text} ${picked ? '' : selectStyles.placeholder}`}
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
});
