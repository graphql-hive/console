import {
  useId,
  useRef,
  useState,
  type KeyboardEvent,
  type ReactElement,
  type ReactNode,
} from 'react';
import { rowAttributes, RowContent } from '../../floating/menu/menu';
import { Field } from '../../forms/field/field';
import { Icon } from '../../foundations/icon/icon';
import { Scroller } from '../../layouts/scroll-area/scroll-area';
import { Button } from '../../primitives/button/button';
import { CheckboxMark } from '../../primitives/checkbox/checkbox-mark';
import { Input } from '../../primitives/input/input';
import { SearchField } from '../../primitives/search-field/search-field';
import { Slider } from '../../primitives/slider/slider';
import { menuStyles } from '../../floating/menu/menu.css';
import { filterPanelStyles } from './filter-panel.css';

export type FilterOption = {
  value: string;
  label: string;
  /** Draws the label struck through, for a value that no longer exists. Say why in the `note`. */
  struck?: boolean;
  disabled?: boolean;
};

/** The search at the top of a list of options. */
export type FilterPanelSearch = {
  /** Names the field for assistive technology. */
  label: string;
  placeholder?: string;
  /** Names the button that empties the field. */
  clearLabel: string;
  /**
   * The text, when the host does the searching and passes the matching `options`. Without it the
   * panel keeps the text and narrows the options by their labels.
   */
  value?: string;
  onValueChange?: (value: string) => void;
};

type ListShared = {
  /** Names the list for assistive technology: "Clients". */
  label: string;
  options: readonly FilterOption[];
  /** Pass it from 15 options up, or when the list is cut to the most frequent values. */
  search?: FilterPanelSearch;
  /** Under the list: says when the list is cut short, or what a struck-through option means. */
  note?: ReactNode;
  /** Shown in place of the list when nothing matches. */
  empty: ReactNode;
};

export type FilterPanelItemsProps = ListShared & {
  /** Picks several, each with a checkbox. The picked ones come first when the panel opens. */
  kind: 'items';
  value: readonly string[];
  onValueChange: (value: string[]) => void;
};

export type FilterPanelSingleProps = ListShared & {
  /** Picks one, shown with a check. */
  kind: 'single';
  value: string;
  onValueChange: (value: string) => void;
};

export type FilterPanelTextProps = {
  /** Filters as the person types. */
  kind: 'text';
  label: string;
  placeholder?: string;
  clearLabel: string;
  value: string;
  onValueChange: (value: string) => void;
};

export type FilterPanelRangeProps = {
  /** Two numbers, typed or dragged. */
  kind: 'range';
  min: number;
  max: number;
  step?: number;
  value: readonly [number, number];
  onValueChange: (value: [number, number]) => void;
  /** The two fields' labels with their unit: "Min (ms)" and "Max (ms)". */
  labels: { min: string; max: string };
};

export type FilterPanelListProps = {
  /** Values the person types or pastes, such as trace IDs. */
  kind: 'list';
  /** Names the field for assistive technology. */
  label: string;
  placeholder?: string;
  clearLabel: string;
  value: readonly string[];
  onValueChange: (value: string[]) => void;
  labels: { clearAll: string; remove: (value: string) => string };
};

export type FilterPanelProps =
  | FilterPanelItemsProps
  | FilterPanelSingleProps
  | FilterPanelTextProps
  | FilterPanelRangeProps
  | FilterPanelListProps;

function Options(props: FilterPanelItemsProps | FilterPanelSingleProps): ReactElement {
  const { label, options, search, note, empty } = props;
  const id = useId();
  const [typed, setTyped] = useState('');
  const [active, setActive] = useState(0);
  const [keyboard, setKeyboard] = useState(false);
  // The order is settled when the panel opens, so a row doesn't jump as it is picked.
  const opened = useRef<ReadonlySet<string>>();
  opened.current ??= new Set(props.kind === 'items' ? props.value : []);
  const first = opened.current;

  const query = search?.value ?? typed;
  const narrowed =
    search && search.value === undefined && query
      ? options.filter(option => option.label.toLowerCase().includes(query.toLowerCase()))
      : options;
  const shown = [
    ...narrowed.filter(option => first.has(option.value)),
    ...narrowed.filter(option => !first.has(option.value)),
  ];
  const at = Math.min(active, shown.length - 1);
  const optionId = (index: number) => `${id}-${index}`;
  const picked = (option: FilterOption) =>
    props.kind === 'items' ? props.value.includes(option.value) : props.value === option.value;

  const choose = (index: number) => {
    const option = shown[index];
    if (!option || option.disabled) {
      return;
    }
    if (props.kind === 'single') {
      props.onValueChange(option.value);
    } else {
      props.onValueChange(
        props.value.includes(option.value)
          ? props.value.filter(other => other !== option.value)
          : [...props.value, option.value],
      );
    }
  };

  const onKeyDown = (event: KeyboardEvent<HTMLElement>) => {
    const typing = event.target instanceof HTMLInputElement;
    const moves: Record<string, number> = {
      ArrowDown: Math.min(at + 1, shown.length - 1),
      ArrowUp: Math.max(at - 1, 0),
      ...(typing ? {} : { Home: 0, End: shown.length - 1 }),
    };
    const move = moves[event.key];
    if (move !== undefined) {
      event.preventDefault();
      setKeyboard(true);
      setActive(move);
      document.getElementById(optionId(move))?.scrollIntoView({ block: 'nearest' });
    } else if (event.key === 'Enter' || (event.key === ' ' && !typing)) {
      event.preventDefault();
      choose(at);
    }
  };

  const listbox = {
    'aria-activedescendant': shown.length > 0 ? optionId(at) : undefined,
    onKeyDown,
  };

  return (
    <div className={filterPanelStyles.panel}>
      {search ? (
        <SearchField
          variant="bar"
          role="combobox"
          aria-expanded
          aria-controls={`${id}-list`}
          aria-autocomplete="list"
          label={search.label}
          placeholder={search.placeholder}
          clearLabel={search.clearLabel}
          value={query}
          onValueChange={next => {
            setTyped(next);
            setActive(0);
            search.onValueChange?.(next);
          }}
          {...listbox}
        />
      ) : null}
      <Scroller className={filterPanelStyles.scroll} focusable={false}>
        <div
          id={`${id}-list`}
          role="listbox"
          aria-label={label}
          aria-multiselectable={props.kind === 'items' || undefined}
          className={filterPanelStyles.list}
          {...(keyboard ? { 'data-keyboard': '' } : {})}
          tabIndex={search ? -1 : 0}
          {...(search ? {} : listbox)}
          onPointerMove={() => setKeyboard(false)}
          // Clicking an option must not take focus from the search.
          onMouseDown={event => (search ? event.preventDefault() : undefined)}
        >
          {shown.length === 0 ? <p className={filterPanelStyles.note}>{empty}</p> : null}
          {shown.map((option, index) => (
            <div
              key={option.value}
              id={optionId(index)}
              role="option"
              tabIndex={-1}
              aria-selected={picked(option)}
              aria-current={props.kind === 'single' && picked(option) ? 'true' : undefined}
              aria-disabled={option.disabled || undefined}
              {...rowAttributes({})}
              {...(option.disabled ? { 'data-disabled': '' } : {})}
              {...(index === at ? { 'data-highlighted': '' } : {})}
              onPointerMove={() => setActive(index)}
              onClick={() => choose(index)}
            >
              <RowContent
                start={props.kind === 'items' ? <CheckboxMark checked={picked(option)} /> : null}
                end={
                  props.kind === 'single' && picked(option) ? (
                    <span className={menuStyles.check}>
                      <Icon name="check" />
                    </span>
                  ) : null
                }
              >
                {option.struck ? <s>{option.label}</s> : option.label}
              </RowContent>
            </div>
          ))}
          {note && shown.length > 0 ? <p className={filterPanelStyles.note}>{note}</p> : null}
        </div>
      </Scroller>
    </div>
  );
}

function Range({
  min,
  max,
  step = 1,
  value,
  onValueChange,
  labels,
}: FilterPanelRangeProps): ReactElement {
  const [low, high] = value;
  // What is being typed, kept as text so a half-typed number isn't corrected under the cursor.
  const [typing, setTyping] = useState<{ end: 0 | 1; text: string }>();
  const clamp = (number: number) => Math.min(max, Math.max(min, number));

  const field = (end: 0 | 1) => (
    <Field label={end === 0 ? labels.min : labels.max}>
      <Input
        inputMode="numeric"
        value={typing?.end === end ? typing.text : String(value[end])}
        onChange={event => {
          const text = event.target.value;
          setTyping({ end, text });
          const number = Number(text);
          if (text.trim() !== '' && Number.isFinite(number)) {
            onValueChange(
              end === 0
                ? [clamp(Math.min(number, high)), high]
                : [low, clamp(Math.max(number, low))],
            );
          }
        }}
        onBlur={() => setTyping(undefined)}
      />
    </Field>
  );

  return (
    <div className={filterPanelStyles.range}>
      <div className={filterPanelStyles.bounds}>
        {field(0)}
        {field(1)}
      </div>
      <Slider
        label={[labels.min, labels.max]}
        min={min}
        max={max}
        step={step}
        value={value}
        onValueChange={(next: readonly [number, number]) => onValueChange([next[0], next[1]])}
      />
    </div>
  );
}

function List({
  label,
  placeholder,
  clearLabel,
  value,
  onValueChange,
  labels,
}: FilterPanelListProps): ReactElement {
  const [text, setText] = useState('');

  const add = (typed: string) => {
    const added = typed.split(/[\s,]+/).filter(Boolean);
    if (added.length > 0) {
      onValueChange([...new Set([...value, ...added])]);
    }
    setText('');
  };

  return (
    <div className={filterPanelStyles.panel}>
      <SearchField
        variant="bar"
        label={label}
        placeholder={placeholder}
        clearLabel={clearLabel}
        value={text}
        // Several values pasted at once go straight into the list.
        onValueChange={next => (/[\s,]\S/.test(next.trim()) ? add(next) : setText(next))}
        onKeyDown={event => {
          if (event.key === 'Enter') {
            event.preventDefault();
            add(text);
          }
        }}
      />
      {value.length > 0 ? (
        <Scroller className={filterPanelStyles.scroll} focusable={false}>
          <ul className={filterPanelStyles.list}>
            {value.map(entry => (
              <li key={entry} className={filterPanelStyles.entry}>
                <span className={filterPanelStyles.entryText}>{entry}</span>
                <Button
                  iconOnly
                  variant="ghost"
                  size="xs"
                  icon="x"
                  label={labels.remove(entry)}
                  onClick={() => onValueChange(value.filter(other => other !== entry))}
                />
              </li>
            ))}
            <li className={filterPanelStyles.footer}>
              <Button variant="ghost" size="sm" onClick={() => onValueChange([])}>
                {labels.clearAll}
              </Button>
            </li>
          </ul>
        </Scroller>
      ) : null}
    </div>
  );
}

/**
 * What one filter opens, from a FilterRow chip or from the FilterMenu. It holds no surface of its
 * own: it goes in a popover.
 */
export function FilterPanel(props: FilterPanelProps): ReactElement {
  switch (props.kind) {
    case 'items':
    case 'single':
      return <Options {...props} />;
    case 'range':
      return <Range {...props} />;
    case 'list':
      return <List {...props} />;
    case 'text':
      return (
        <div className={filterPanelStyles.panel}>
          <SearchField
            variant="bar"
            label={props.label}
            placeholder={props.placeholder}
            clearLabel={props.clearLabel}
            value={props.value}
            onValueChange={props.onValueChange}
          />
        </div>
      );
  }
}
