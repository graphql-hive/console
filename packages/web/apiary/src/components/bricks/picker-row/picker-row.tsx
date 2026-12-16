import type { ReactElement, ReactNode } from 'react';
import { pickerRowStyles as styles } from './picker-row.css';

export type PickerRowProps = {
  /** An operation's or a field's name, in the code face. */
  name: string;
  /** What it is or where: "query", "Query.user  User". */
  detail: ReactNode;
  /** A quiet word at the end: "4 min ago", "Add". */
  end?: ReactNode;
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
export const PickerRow = ({
  name,
  detail,
  end,
  active = false,
  onClick,
  onMouseEnter,
  optionId,
}: PickerRowProps): ReactElement => (
  <button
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
