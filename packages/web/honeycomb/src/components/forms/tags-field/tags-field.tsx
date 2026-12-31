import { useId, useRef, useState, type ReactElement, type ReactNode } from 'react';
import {
  Field,
  Input,
  Row,
  rowAttributes,
  RowContent,
  Stack,
  Tag,
} from '@graphql-hive/honeycomb-primitives';
import { floatingStyles } from '@graphql-hive/honeycomb-primitives/components/floating/floating/floating.css';
import { tagsFieldStyles as styles } from './tags-field.css';

export type TagsFieldProps = {
  label: string;
  /** The tags added so far, in the order they were added. */
  value: readonly string[];
  onValueChange: (value: string[]) => void;
  /** Tags to offer while the field has the focus. The ones already added are left out. */
  suggestions?: readonly string[];
  placeholder?: string;
  help?: ReactNode;
  /** Replaces the help line and marks the field as invalid. */
  error?: ReactNode;
  readOnly?: boolean;
  labels: {
    /** Names the list of offered tags for assistive technology. */
    suggestions: string;
    /** Names a tag's remove button: "Remove public". */
    remove: (tag: string) => string;
  };
};

function Suggestion({
  id,
  tag,
  highlighted,
  onPick,
}: {
  id: string;
  tag: string;
  highlighted: boolean;
  onPick: () => void;
}): ReactElement {
  const row = rowAttributes({});
  return (
    <li
      id={id}
      role="option"
      aria-selected={highlighted}
      {...row}
      className={`${row.className} ${styles.option}`}
      data-highlighted={highlighted ? '' : undefined}
      // The input keeps the focus, so the list stays open for the next tag.
      onMouseDown={event => event.preventDefault()}
      onClick={onPick}
    >
      <RowContent>{tag}</RowContent>
    </li>
  );
}

function AddedTag({
  tag,
  onRemove,
  removeLabel,
}: {
  tag: string;
  onRemove?: () => void;
  removeLabel: string;
}): ReactElement {
  return (
    <li>
      {onRemove ? (
        <Tag mono onRemove={onRemove} removeLabel={removeLabel}>
          {tag}
        </Tag>
      ) : (
        <Tag mono>{tag}</Tag>
      )}
    </li>
  );
}

/**
 * A field that collects tags: type one and press Enter, or pick from the ones it offers. The tags
 * added sit under the field, each with a button that removes it.
 */
export function TagsField({
  label,
  value,
  onValueChange,
  suggestions = [],
  placeholder,
  help,
  error,
  readOnly = false,
  labels,
}: TagsFieldProps): ReactElement {
  const listId = useId();
  const input = useRef<HTMLInputElement>(null);
  const [typed, setTyped] = useState('');
  const [focused, setFocused] = useState(false);
  const [dismissed, setDismissed] = useState(false);
  const [highlight, setHighlight] = useState(-1);

  const query = typed.trim().toLowerCase();
  const offered = suggestions.filter(
    tag => !value.includes(tag) && tag.toLowerCase().includes(query),
  );
  const open = focused && !dismissed && !readOnly && offered.length > 0;
  const active = open && highlight >= 0 && highlight < offered.length ? highlight : -1;

  const add = (tag: string) => {
    const next = tag.trim();
    if (next && !value.includes(next)) {
      onValueChange([...value, next]);
    }
    setTyped('');
    setHighlight(-1);
  };

  return (
    <Stack gap={2}>
      <Field label={label} help={help} error={error}>
        <div className={styles.anchor}>
          <Input
            ref={input}
            role="combobox"
            aria-expanded={open}
            aria-controls={open ? listId : undefined}
            aria-activedescendant={active >= 0 ? `${listId}-${active}` : undefined}
            aria-autocomplete="list"
            autoComplete="off"
            spellCheck={false}
            invalid={error ? true : undefined}
            readOnly={readOnly}
            placeholder={placeholder}
            value={typed}
            onChange={event => {
              setTyped(event.currentTarget.value);
              setDismissed(false);
              setHighlight(-1);
            }}
            onFocus={() => {
              setFocused(true);
              setDismissed(false);
            }}
            onBlur={() => setFocused(false)}
            onKeyDown={event => {
              if (readOnly) return;
              if (event.key === 'ArrowDown' && offered.length > 0) {
                event.preventDefault();
                setDismissed(false);
                setHighlight(active + 1 >= offered.length ? 0 : active + 1);
              } else if (event.key === 'ArrowUp' && open) {
                event.preventDefault();
                setHighlight(active <= 0 ? offered.length - 1 : active - 1);
              } else if (event.key === 'Enter' && (active >= 0 || typed.trim() !== '')) {
                // Enter adds a tag here; it must not send the form around the field.
                event.preventDefault();
                add(active >= 0 ? offered[active]! : typed);
              } else if (event.key === 'Escape' && open) {
                event.stopPropagation();
                setDismissed(true);
              } else if (event.key === 'Backspace' && typed === '' && value.length > 0) {
                onValueChange(value.slice(0, -1));
              }
            }}
          />
          {open ? (
            <ul
              id={listId}
              role="listbox"
              aria-label={labels.suggestions}
              className={`${floatingStyles.floating({ kind: 'menu' })} ${styles.list}`}
            >
              {offered.map((tag, index) => (
                <Suggestion
                  key={tag}
                  id={`${listId}-${index}`}
                  tag={tag}
                  highlighted={index === active}
                  onPick={() => add(tag)}
                />
              ))}
            </ul>
          ) : null}
        </div>
      </Field>
      {value.length > 0 ? (
        <Row gap={1} align="stretch" wrap render={<ul aria-label={label} />}>
          {value.map(tag => (
            <AddedTag
              key={tag}
              tag={tag}
              onRemove={
                readOnly
                  ? undefined
                  : () => {
                      onValueChange(value.filter(other => other !== tag));
                      // The x goes with its tag, so the focus moves to where the next one is typed.
                      input.current?.focus();
                    }
              }
              removeLabel={labels.remove(tag)}
            />
          ))}
        </Row>
      ) : null}
    </Stack>
  );
}
