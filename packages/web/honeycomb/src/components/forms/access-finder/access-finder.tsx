import { useEffect, useRef, type ReactElement, type ReactNode } from 'react';
import { Button, Icon, Popover, SearchField } from '@graphql-hive/honeycomb-primitives';
import { ResourcePickerColumn, type ResourcePickerColumnProps } from './resource-picker-column';
import { accessFinderStyles as styles } from './access-finder.css';

export type AccessFinderProps = {
  /** The element that opens the finder: Add access, or the pencil on a line. */
  trigger: ReactElement<Record<string, unknown>>;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** What the finder is, for assistive technology: "Add access". */
  label: string;
  /** Filters the step that is open. The app does the filtering and passes the matching rows. */
  search: {
    /** Names the field for assistive technology. */
    label: string;
    /** "Find a target". */
    placeholder: string;
    clearLabel: string;
    value: string;
    onValueChange: (value: string) => void;
  };
  /**
   * The way back a step, with where the person is: "storefront-api › production". Leave it out on the
   * first step, and where there is no step to go back to.
   */
  back?: { crumb: ReactNode; label: string; onClick: () => void };
  /** The step that is open. Its `title` names the step. */
  list: Omit<ResourcePickerColumnProps, 'listRef'>;
  /** Add, or Save when a line is being edited. Leave it out on a step with nothing to tick. */
  confirm?: { label: string; onClick: () => void; disabled?: boolean };
  labels: { cancel: string };
};

/**
 * Where one line of access is put together: it drills project, then target, then subgraphs, one
 * list at a time, and Add makes the line. The app holds the step, the ticks and the search text,
 * and passes the list for the step that is open.
 */
export function AccessFinder({
  trigger,
  open,
  onOpenChange,
  label,
  search,
  back,
  list,
  confirm,
  labels,
}: AccessFinderProps): ReactElement {
  const field = useRef<HTMLInputElement>(null);
  const listbox = useRef<HTMLDivElement>(null);
  const step = useRef(list.title);

  // A new step starts in the search, since the list the focus was in is gone.
  useEffect(() => {
    if (step.current !== list.title) {
      step.current = list.title;
      field.current?.focus();
    }
  }, [list.title]);

  return (
    <Popover trigger={trigger} label={label} open={open} onOpenChange={onOpenChange}>
      <div className={styles.finder}>
        <SearchField
          ref={field}
          variant="inset"
          label={search.label}
          placeholder={search.placeholder}
          clearLabel={search.clearLabel}
          value={search.value}
          onValueChange={search.onValueChange}
          onKeyDown={event => {
            if (event.key === 'ArrowDown') {
              event.preventDefault();
              listbox.current?.focus();
            }
          }}
        />
        {back ? (
          <button
            type="button"
            className={styles.crumb}
            aria-label={back.label}
            onClick={back.onClick}
          >
            <Icon name="caret-left" />
            <span className={styles.crumbText}>{back.crumb}</span>
          </button>
        ) : null}
        <div className={styles.list}>
          <ResourcePickerColumn {...list} listRef={listbox} />
        </div>
        <div className={styles.actions}>
          {confirm ? (
            <Button
              variant="primary"
              size="sm"
              disabled={confirm.disabled}
              onClick={confirm.onClick}
            >
              {confirm.label}
            </Button>
          ) : null}
          <Button variant="ghost" size="sm" onClick={() => onOpenChange(false)}>
            {labels.cancel}
          </Button>
        </div>
      </div>
    </Popover>
  );
}
