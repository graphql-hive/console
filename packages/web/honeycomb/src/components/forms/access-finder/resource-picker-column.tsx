import {
  useId,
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
  rowAttributes,
  RowContent,
} from '@graphql-hive/honeycomb-primitives';
import { menuStyles } from '@graphql-hive/honeycomb-primitives/components/floating/menu/menu.css';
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
  active: boolean;
  onActive: () => void;
  onChoose: () => void;
};

function OptionRow({ option, id, active, onActive, onChoose }: OptionRowProps): ReactElement {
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
      onPointerMove={onActive}
      onClick={onChoose}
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
}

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

function SkeletonRow({ length }: { length: (typeof SKELETON)[number] }): ReactElement {
  return (
    <div className={styles.skeletonRow}>
      <span className={styles.skeletonLead} />
      <span className={styles.skeletonText}>
        <span className={styles.skeletonBar[length]} />
      </span>
    </div>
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
  rows = [],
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
  const [active, setActive] = useState(0);
  const [keyboard, setKeyboard] = useState(false);

  const covered = all?.checked ?? false;
  const options: Option[] = [
    ...(all ? [{ id: `${id}-all`, label: all.label, checked: all.checked, all: true }] : []),
    ...rows.map(row => (covered ? { ...row, checked: true, opens: false, disabled: true } : row)),
  ];
  const at = Math.min(active, options.length - 1);
  const optionId = (index: number) => `${id}-${index}`;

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

  const onKeyDown = (event: KeyboardEvent<HTMLElement>) => {
    const moves: Record<string, number> = {
      ArrowDown: Math.min(at + 1, options.length - 1),
      ArrowUp: Math.max(at - 1, 0),
      Home: 0,
      End: options.length - 1,
    };
    const move = moves[event.key];
    if (move !== undefined) {
      event.preventDefault();
      setKeyboard(true);
      setActive(move);
      document.getElementById(optionId(move))?.scrollIntoView({ block: 'nearest' });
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
      <Scroller className={styles.scroll} focusable={false}>
        {state === 'list' ? (
          <>
            <div
              ref={listRef}
              role="listbox"
              aria-labelledby={`${id}-title`}
              aria-multiselectable
              aria-activedescendant={options.length > 0 ? optionId(at) : undefined}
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
                  active={index === at}
                  onActive={() => setActive(index)}
                  onChoose={() => choose(index)}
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
              <SkeletonRow key={index} length={length} />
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
