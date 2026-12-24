import { forwardRef } from 'react';
import { Menu } from '../../floating/menu/menu';
import { Icon } from '../../foundations/icon/icon';
import { useFieldMessage } from '../field/field-message';
import { inputStyles } from '../input/input.css';
import { selectStyles } from './select.css';

export type MultiSelectProps = {
  /** The picked options' values. None picked means all of them. */
  value: readonly string[];
  // Written as a method so a handler that takes narrower values than `string` still fits.
  onValueChange(value: readonly string[]): void;
  options: readonly { value: string; label: string; disabled?: boolean }[];
  /** The first row, which stands for every option, now and later: "All projects". */
  allLabel: string;
  /** What the closed field reads: "All projects", "graphql-hive, 2 more". */
  display: string;
  disabled?: boolean;
  /** Names the field for assistive technology. In a Field, repeat the Field's label. */
  'aria-label': string;
};

/**
 * A field that picks all or some of a list from a menu of checkboxes as wide as the field. Ticking
 * the first row clears the rest, and ticking any other unticks it. The menu stays open. Its ref is
 * the button that opens the menu.
 */
export const MultiSelect = forwardRef<HTMLButtonElement, MultiSelectProps>(function MultiSelect(
  { value, onValueChange, options, allLabel, display, disabled, 'aria-label': label },
  ref,
) {
  const message = useFieldMessage();
  return (
    <Menu
      trigger={
        <button
          ref={ref}
          type="button"
          className={`${inputStyles.field({ lines: 'one' })} ${selectStyles.trigger}`}
          aria-label={`${label}: ${display}`}
          {...message}
          disabled={disabled}
        >
          <span className={selectStyles.value}>{display}</span>
          <Icon name="caret-down" />
        </button>
      }
      items={[
        {
          type: 'checkbox',
          label: allLabel,
          checked: value.length === 0,
          onCheckedChange: () => onValueChange([]),
        },
        { type: 'divider' },
        ...options.map(option => ({
          type: 'checkbox' as const,
          label: option.label,
          disabled: option.disabled,
          checked: value.includes(option.value),
          onCheckedChange: (checked: boolean) =>
            onValueChange(
              checked ? [...value, option.value] : value.filter(picked => picked !== option.value),
            ),
        })),
      ]}
    />
  );
});
