import { forwardRef, useCallback, useRef, type ComponentPropsWithoutRef } from 'react';
import { Icon } from '../../foundations/icon/icon';
import { KeyCombo } from '../kbd/kbd';
import { searchFieldStyles } from './search-field.css';

export type SearchFieldProps = Omit<
  ComponentPropsWithoutRef<'input'>,
  'className' | 'style' | 'children' | 'type' | 'value' | 'onChange'
> & {
  /**
   * Figma's `style`. `plain` has no surface, for the top of a menu; `inset` is a filled field for
   * menus and panels; `raised` floats, with a shadow; `bar` runs edge to edge at the top of a
   * floating panel, with a rule under it and the icon at the end.
   */
  variant?: 'plain' | 'inset' | 'raised' | 'bar';
  value: string;
  onValueChange: (value: string) => void;
  /** Names the field for assistive technology. The placeholder is not a name. */
  label: string;
  /** Names the button that empties the field, for assistive technology. */
  clearLabel: string;
  /** Where the person is in the matches, such as "1 of 3". */
  count?: string;
  /** The keys that focus the field, shown while it is empty. */
  shortcut?: readonly string[];
};

/** A search input. It only holds the text: the host does the searching. */
export const SearchField = forwardRef<HTMLInputElement, SearchFieldProps>(function SearchField(
  { variant = 'plain', value, onValueChange, label, clearLabel, count, shortcut, ...rest },
  ref,
) {
  const inner = useRef<HTMLInputElement | null>(null);
  // Stable, so a host's callback ref is not called again on every keystroke.
  const setInput = useCallback(
    (element: HTMLInputElement | null) => {
      inner.current = element;
      if (typeof ref === 'function') {
        ref(element);
      } else if (ref) {
        ref.current = element;
      }
    },
    [ref],
  );
  const clear = value ? (
    <button
      type="button"
      className={searchFieldStyles.clear}
      aria-label={clearLabel}
      onClick={() => {
        onValueChange('');
        inner.current?.focus();
      }}
    >
      <Icon name="x" />
    </button>
  ) : null;

  return (
    <label className={searchFieldStyles.field({ variant })}>
      {variant === 'bar' ? null : <Icon name="magnifying-glass" />}
      <input
        ref={setInput}
        autoComplete="off"
        spellCheck={false}
        {...rest}
        type="text"
        aria-label={label}
        className={searchFieldStyles.input}
        value={value}
        onChange={event => onValueChange(event.target.value)}
      />
      {count ? (
        <span className={searchFieldStyles.count} aria-live="polite">
          {count}
        </span>
      ) : null}
      {shortcut && !value ? <KeyCombo keys={shortcut} size="sm" /> : null}
      {clear ?? (variant === 'bar' ? <Icon name="magnifying-glass" /> : null)}
    </label>
  );
});
