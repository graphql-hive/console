import type { ReactElement } from 'react';
import * as styles from './toggle.css';

/** The switch drawn without its behavior, for a row that is itself the control. */
export function ToggleMark({ checked }: { checked: boolean }): ReactElement {
  const state = checked ? { 'data-checked': '' } : {};

  return (
    <span className={styles.toggle} aria-hidden {...state}>
      <span className={styles.knob} {...state} />
    </span>
  );
}
