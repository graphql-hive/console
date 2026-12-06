import { forwardRef, type ReactNode } from 'react';
import { Switch } from '@base-ui/react/switch';
import * as styles from './toggle.css';

export type ToggleProps = Omit<Switch.Root.Props, 'className' | 'style' | 'children' | 'render'> & {
  /**
   * A label before the switch, for a setting about the part of the page it sits on, such as Show
   * descriptions in a SectionHead. Without it, give the switch an `aria-label`.
   */
  label?: ReactNode;
};

/** An on/off switch that takes effect at once. A setting on its own line is a SettingRow. */
export const Toggle = forwardRef<HTMLElement, ToggleProps>(function Toggle(
  { label, ...props },
  ref,
) {
  const control = (
    <Switch.Root ref={ref} {...props} className={styles.toggle}>
      <Switch.Thumb className={styles.knob} />
    </Switch.Root>
  );

  if (label === undefined) {
    return control;
  }

  return (
    <label className={styles.labeled}>
      <span className={styles.label}>{label}</span>
      {control}
    </label>
  );
});
