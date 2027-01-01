import { forwardRef, type ReactNode } from 'react';
import { pickerRowStyles as styles } from './picker-row.css';

export type PickerRowProps = {
  /** An operation's or a field's name, in the code face. */
  name: string;
  /** What it is or where: "query", "Query.user  User". */
  detail: ReactNode;
  /** A quiet word at the end: "4 min ago", "Add". */
  end?: ReactNode;
  /**
   * A small button after the row, shown while the row is hovered or holds the focus, such as
   * Delete. It sits beside the row's own button, not inside it.
   */
  action?: ReactNode;
  /** The row the keyboard is on. */
  active?: boolean;
  onClick: () => void;
  onMouseEnter?: () => void;
  /**
   * Makes the row an option of a listbox that a search field steers, with this id for the field's
   * `aria-activedescendant`. The focus stays in the field, so the row is not a tab stop.
   */
  optionId?: string;
};

/** One row in an Apiary picker, such as the operations list or the field search. */
export const PickerRow = forwardRef<HTMLButtonElement, PickerRowProps>(function PickerRow(
  { name, detail, end, action, active = false, onClick, onMouseEnter, optionId },
  ref,
) {
  const row = (
    <button
      ref={ref}
      type="button"
      className={styles.row}
      {...(active ? { 'data-active': '' } : {})}
      {...(optionId === undefined
        ? {}
        : { id: optionId, role: 'option', 'aria-selected': active, tabIndex: -1 })}
      onClick={onClick}
      onMouseEnter={onMouseEnter}
    >
      <span className={styles.name}>{name}</span>
      <span className={styles.detail}>{detail}</span>
      {end ? <span className={styles.end}>{end}</span> : null}
    </button>
  );
  if (!action) return row;
  return (
    <div className={styles.withAction}>
      {row}
      <span className={styles.action}>{action}</span>
    </div>
  );
});
