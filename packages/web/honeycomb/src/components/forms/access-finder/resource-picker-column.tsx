import {
  memo,
  useCallback,
  useId,
  useMemo,
  useState,
  type KeyboardEvent,
  type ReactElement,
  type ReactNode,
  type Ref,
} from 'react';
import {
  Button,
  CheckboxMark,
  Icon,
  MenuSkeletonRow,
  rowAttributes,
  RowContent,
} from '@graphql-hive/honeycomb-primitives';
import { menuStyles } from '@graphql-hive/honeycomb-primitives/components/floating/menu/menu.css';
import { useActiveDescendant } from '@graphql-hive/honeycomb-primitives/hooks/use-active-descendant';
import { useLatest } from '@graphql-hive/honeycomb-primitives/hooks/use-latest';
import { Scroller } from '@graphql-hive/honeycomb-primitives/scroller';
import { resourcePickerColumnStyles as styles } from './resource-picker-column.css';

export type ResourcePickerRow = {
  id: string;
  label: string;
  /** Draws a box, ticked or not: choosing the row ticks it. Leave it out for a row that only opens. */
  checked?: boolean;
  /** Draws an arrow: choosing the row opens what is inside it. */
  opens?: boolean;
  disabled?: boolean;
};

export type ResourcePickerSection = {
  /** The list's name and how many of it are ticked: "Apps · 2". */
  label: ReactNode;
  onOpen: () => void;
};

export type ResourcePickerColumnProps = {
  /**
   * `message` has nothing to choose and says why, `loading` is waiting for the list and `error`
   * couldn't load it.
   */
  state?: 'list' | 'message' | 'loading' | 'error';
  /** What is listed: "Targets". */
  title: string;
  /** How many are ticked, after the title: "2 of 4". */
  count?: ReactNode;
  /**
   * The first row, which covers everything listed and anything added later. While it is ticked,
   * every row under it is drawn ticked and can't be changed.
   */
  all?: { label: string; checked: boolean; onCheckedChange: (checked: boolean) => void };
  rows?: readonly ResourcePickerRow[];
  /** A row was chosen: tick or untick it, or open it. */
  onRowChoose?: (id: string) => void;
  /** What `message` and `error` say. */
  message?: ReactNode;
  /** Asks for the list again, from `error`. */
  onRetry?: () => void;
  /** A field under the rows for a name that isn't listed yet. Enter calls `onAdd`. */
  addByName?: {
    /** Names the field for assistive technology. */
    label: string;
    placeholder: string;
    value: string;
    onValueChange: (value: string) => void;
    onAdd: () => void;
    /** Why the name can't be added: "Use a–z, 0–9 and hyphens." */
    error?: ReactNode;
  };
  /** A closed list over this one, such as Subgraphs while Apps is open. */
  sectionAbove?: ResourcePickerSection;
  /** A closed list under this one. */
  sectionBelow?: ResourcePickerSection;
  labels: { retry: string };
  /** Reaches the list, to move the focus into it. */
  listRef?: Ref<HTMLDivElement>;
};

const SKELETON = ['long', 'medium', 'long', 'short'] as const;

type Option = ResourcePickerRow & { all?: boolean };

type OptionRowProps = {
  option: Option;
  id: string;
  index: number;
  active: boolean;
  onActive: (index: number) => void;
  onChoose: (index: number) => void;
};

const NO_ROWS: readonly ResourcePickerRow[] = [];

// Memoized: the pointer and the arrow keys move the highlight on every step, and only the row
// that loses it and the row that gains it should render.
const OptionRow = memo(function OptionRow({
  option,
  id,
  index,
  active,
  onActive,
  onChoose,
}: OptionRowProps): ReactElement {
  return (
    <div
      id={id}
      role="option"
      tabIndex={-1}
      aria-selected={option.checked}
      aria-disabled={option.disabled || undefined}
      {...rowAttributes({})}
      {...(option.disabled ? { 'data-disabled': '' } : {})}
      {...(active ? { 'data-highlighted': '' } : {})}
      onPointerMove={() => onActive(index)}
      onClick={() => onChoose(index)}
    >
      <RowContent
        start={option.checked === undefined ? null : <CheckboxMark checked={option.checked} />}
        end={
          option.opens ? (
            <span className={menuStyles.trailing}>
              <Icon name="caret-right" />
            </span>
          ) : null
        }
      >
        {option.label}
      </RowContent>
    </div>
  );
});

function SectionBar({
  side,
  label,
  onOpen,
}: ResourcePickerSection & { side: 'above' | 'below' }): ReactElement {
  return (
    <button type="button" className={styles.section[side]} onClick={onOpen}>
      <Icon name="caret-right" />
      <span className={styles.sectionLabel}>{label}</span>
    </button>
  );
}

/**
 * One list of things to give access to: projects, a project's targets, a target's subgraphs. Rows
 * with a box are ticked, rows with an arrow open the next list. It has no surface of its own and
 * takes the size its parent gives it; a long list scrolls.
 */
export function ResourcePickerColumn({
  state = 'list',
  title,
  count,
  all,
  rows = NO_ROWS,
  onRowChoose,
  message,
  onRetry,
  addByName,
  sectionAbove,
  sectionBelow,
  labels,
  listRef,
}: ResourcePickerColumnProps): ReactElement {
  const id = useId();
  const [keyboard, setKeyboard] = useState(false);

  const hasAll = all !== undefined;
  const allLabel = all?.label;
  const covered = all?.checked ?? false;
  // The same objects until what they are made from changes, so the rows keep their identity.
  const options = useMemo<Option[]>(
    () => [
      ...(hasAll && allLabel !== undefined
        ? [{ id: `${id}-all`, label: allLabel, checked: covered, all: true }]
        : []),
      ...rows.map(row => (covered ? { ...row, checked: true, opens: false, disabled: true } : row)),
    ],
    [hasAll, allLabel, covered, rows, id],
  );
  const {
    active: at,
    setActive,
    optionId,
    activeId,
    onMoveKey,
  } = useActiveDescendant({ count: options.length, homeEnd: true, scroll: true });

  const choose = (index: number) => {
    const option = options[index];
    if (!option || option.disabled) {
      return;
    }
    if (option.all) {
      all?.onCheckedChange(!all.checked);
    } else {
      onRowChoose?.(option.id);
    }
  };

  const latestChoose = useLatest(choose);
  const onChoose = useCallback((index: number) => latestChoose.current(index), [latestChoose]);

  const onKeyDown = (event: KeyboardEvent<HTMLElement>) => {
    if (onMoveKey(event)) {
      setKeyboard(true);
    } else if (
      event.key === 'Enter' ||
      event.key === ' ' ||
      (event.key === 'ArrowRight' && options[at]?.opens)
    ) {
      event.preventDefault();
      choose(at);
    }
  };

  return (
    <div className={styles.column}>
      {sectionAbove ? <SectionBar side="above" {...sectionAbove} /> : null}
      <div className={styles.head}>
        <span id={`${id}-title`} className={styles.title}>
          {title}
        </span>
        {count === undefined ? null : <span className={styles.count}>{count}</span>}
      </div>
      <Scroller grow focusable={false}>
        {state === 'list' ? (
          <>
            <div
              ref={listRef}
              role="listbox"
              aria-labelledby={`${id}-title`}
              aria-multiselectable
              aria-activedescendant={activeId}
              className={styles.body}
              {...(keyboard ? { 'data-keyboard': '' } : {})}
              tabIndex={0}
              onKeyDown={onKeyDown}
              onPointerMove={() => setKeyboard(false)}
            >
              {options.map((option, index) => (
                <OptionRow
                  key={option.id}
                  option={option}
                  id={optionId(index)}
                  index={index}
                  active={index === at}
                  onActive={setActive}
                  onChoose={onChoose}
                />
              ))}
            </div>
            {addByName ? (
              <>
                <label className={styles.add}>
                  <Icon name="plus" />
                  <input
                    className={styles.addInput}
                    aria-label={addByName.label}
                    aria-invalid={addByName.error ? true : undefined}
                    aria-describedby={addByName.error ? `${id}-add-error` : undefined}
                    placeholder={addByName.placeholder}
                    value={addByName.value}
                    onChange={event => addByName.onValueChange(event.target.value)}
                    onKeyDown={event => {
                      if (event.key === 'Enter') {
                        event.preventDefault();
                        addByName.onAdd();
                      }
                    }}
                  />
                </label>
                {addByName.error ? (
                  <p id={`${id}-add-error`} role="alert" className={styles.addError}>
                    {addByName.error}
                  </p>
                ) : null}
              </>
            ) : null}
          </>
        ) : null}
        {state === 'loading' ? (
          <div className={styles.body} aria-busy>
            {SKELETON.map((length, index) => (
              <MenuSkeletonRow fill key={index} length={length} />
            ))}
          </div>
        ) : null}
        {state === 'message' || state === 'error' ? (
          <div className={styles.messageRow} role={state === 'error' ? 'alert' : 'status'}>
            <p className={styles.message}>{message}</p>
            {state === 'error' && onRetry ? (
              <Button variant="soft" size="sm" onClick={onRetry}>
                {labels.retry}
              </Button>
            ) : null}
          </div>
        ) : null}
      </Scroller>
      {sectionBelow ? <SectionBar side="below" {...sectionBelow} /> : null}
    </div>
  );
}
