import { forwardRef } from 'react';
import { Switch } from '@base-ui/react/switch';
import * as styles from './toggle.css';

export type ToggleProps = Omit<Switch.Root.Props, 'className' | 'style' | 'children' | 'render'>;

/** An on/off switch that takes effect at once. Give it a visible label beside it, or an `aria-label`. */
export const Toggle = forwardRef<HTMLElement, ToggleProps>(function Toggle(props, ref) {
  return (
    <Switch.Root ref={ref} {...props} className={styles.toggle}>
      <Switch.Thumb className={styles.knob} />
    </Switch.Root>
  );
});
