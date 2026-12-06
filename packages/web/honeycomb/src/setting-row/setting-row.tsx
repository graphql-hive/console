import { useId, type ReactElement, type ReactNode } from 'react';
import { Switch } from '@base-ui/react/switch';
import * as toggle from '../toggle/toggle.css';
import * as styles from './setting-row.css';

export type SettingRowProps = {
  title: ReactNode;
  /** A sentence saying what the setting does. */
  description?: ReactNode;
  checked: boolean;
  onCheckedChange: (checked: boolean) => void;
  /** For a setting the viewer cannot change. The whole row dims. */
  disabled?: boolean;
};

/**
 * A setting on its own line: a title, a description and a switch that takes effect at once. The
 * whole row is the click target. Stack rows without a gap; each draws the rule under it.
 */
export function SettingRow({
  title,
  description,
  checked,
  onCheckedChange,
  disabled = false,
}: SettingRowProps): ReactElement {
  const id = useId();
  const titleId = `${id}-title`;
  const descriptionId = `${id}-description`;

  return (
    <label className={styles.row} {...(disabled ? { 'data-disabled': '' } : {})}>
      <span className={styles.text}>
        <span id={titleId} className={styles.title}>
          {title}
        </span>
        {description === undefined ? null : (
          <span id={descriptionId} className={styles.description}>
            {description}
          </span>
        )}
      </span>
      <Switch.Root
        checked={checked}
        onCheckedChange={next => onCheckedChange(next)}
        disabled={disabled}
        aria-labelledby={titleId}
        aria-describedby={description === undefined ? undefined : descriptionId}
        className={styles.toggle}
      >
        <Switch.Thumb className={toggle.knob} />
      </Switch.Root>
    </label>
  );
}
