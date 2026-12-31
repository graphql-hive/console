import type { ReactElement } from 'react';
import { toggleStyles } from './toggle.css';

/** The switch drawn without its behavior, for a row that is itself the control. */
export function ToggleMark({ checked }: { checked: boolean }): ReactElement {
  const state = checked ? { 'data-checked': '' } : {};

  return (
    <span className={toggleStyles.toggle} aria-hidden {...state}>
      <span className={toggleStyles.knob} {...state} />
    </span>
  );
}
