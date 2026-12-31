import {
  memo,
  useCallback,
  useId,
  useMemo,
  useRef,
  useState,
  type KeyboardEvent,
  type ReactElement,
  type ReactNode,
} from 'react';
import {
  Button,
  CheckboxMark,
  Field,
  Grid,
  Icon,
  Input,
  rowAttributes,
  RowContent,
  SearchField,
  Slider,
} from '@graphql-hive/honeycomb-primitives';
import { menuStyles } from '@graphql-hive/honeycomb-primitives/components/floating/menu/menu.css';
import { useActiveDescendant } from '@graphql-hive/honeycomb-primitives/hooks/use-active-descendant';
import { useLatest } from '@graphql-hive/honeycomb-primitives/hooks/use-latest';
import { Scroller } from '@graphql-hive/honeycomb-primitives/scroller';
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

type FilterPanelOptionProps = {
  option: FilterOption;
  id: string;
  index: number;
  /** Whether many can be picked, which draws a box in place of a tick. */
  many: boolean;
  picked: boolean;
  highlighted: boolean;
  onActive: (index: number) => void;
  onChoose: (index: number) => void;
};

// Memoized: the pointer and the arrow keys move the highlight on every step, and only the row
// that loses it and the row that gains it should render.
const FilterPanelOption = memo(function FilterPanelOption({
  option,
  id,
  index,
  many,
  picked,
  highlighted,
  onActive,
  onChoose,
}: FilterPanelOptionProps): ReactElement {
  return (
    <div
      id={id}
      role="option"
      tabIndex={-1}
      aria-selected={picked}
      aria-current={!many && picked ? 'true' : undefined}
      aria-disabled={option.disabled || undefined}
      {...rowAttributes({})}
      {...(option.disabled ? { 'data-disabled': '' } : {})}
      {...(highlighted ? { 'data-highlighted': '' } : {})}
      onPointerMove={() => onActive(index)}
      onClick={() => onChoose(index)}
    >
      <RowContent
        start={many ? <CheckboxMark checked={picked} /> : null}
        end={
          !many && picked ? (
            <span className={menuStyles.check}>
              <Icon name="check" />
            </span>
          ) : null
        }
      >
        {option.struck ? <s>{option.label}</s> : option.label}
      </RowContent>
    </div>
  );
});

function Options(props: FilterPanelItemsProps | FilterPanelSingleProps): ReactElement {
  const { label, options, search, note, empty } = props;
  const id = useId();
  const [typed, setTyped] = useState('');
  const [keyboard, setKeyboard] = useState(false);
  // The order is settled when the panel opens, so a row doesn't jump as it is picked.
  const opened = useRef<ReadonlySet<string>>();
  opened.current ??= new Set(props.kind === 'items' ? props.value : []);
  const first = opened.current;

  const query = search?.value ?? typed;
  // The panel narrows the list itself unless the host does it through `search.value`.
  const narrowBy = search && search.value === undefined ? query.toLowerCase() : '';
  const shown = useMemo(() => {
    const narrowed = narrowBy
      ? options.filter(option => option.label.toLowerCase().includes(narrowBy))
      : options;
    return [
      ...narrowed.filter(option => first.has(option.value)),
      ...narrowed.filter(option => !first.has(option.value)),
    ];
  }, [options, narrowBy, first]);
  const {
    active: at,
    setActive,
    optionId,
    activeId,
    onMoveKey,
  } = useActiveDescendant({
    count: shown.length,
    homeEnd: event => !(event.target instanceof HTMLInputElement),
    scroll: true,
  });
  const { value } = props;
  const pickedValues = useMemo(() => new Set(typeof value === 'string' ? [value] : value), [value]);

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

  const latestChoose = useLatest(choose);
  const onChoose = useCallback((index: number) => latestChoose.current(index), [latestChoose]);

  const onKeyDown = (event: KeyboardEvent<HTMLElement>) => {
    const typing = event.target instanceof HTMLInputElement;
    if (onMoveKey(event)) {
      setKeyboard(true);
    } else if (event.key === 'Enter' || (event.key === ' ' && !typing)) {
      event.preventDefault();
      choose(at);
    }
  };

  const listbox = {
    'aria-activedescendant': activeId,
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
      <Scroller maxHeight={320} focusable={false}>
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
            <FilterPanelOption
              key={option.value}
              option={option}
              id={optionId(index)}
              index={index}
              many={props.kind === 'items'}
              picked={pickedValues.has(option.value)}
              highlighted={index === at}
              onActive={setActive}
              onChoose={onChoose}
            />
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
      <Grid columns={2} gap={3}>
        {field(0)}
        {field(1)}
      </Grid>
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
        <Scroller maxHeight={320} focusable={false}>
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
