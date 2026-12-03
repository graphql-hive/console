import type { ReactElement } from 'react';
import * as styles from './checkbox.css';

/** The checkbox drawn without its behavior, for a row that is itself the control. */
export function CheckboxMark({ checked }: { checked: boolean }): ReactElement {
  const state = checked ? { 'data-checked': '' } : {};

  return (
    <span className={styles.checkbox} aria-hidden {...state}>
      <svg className={styles.tick} viewBox="0 0 16 16" {...state}>
        <path className={styles.tickPath} d="M4 8L7 11L12 5" pathLength={1} />
      </svg>
    </span>
  );
}
