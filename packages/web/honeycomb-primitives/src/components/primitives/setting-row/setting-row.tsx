import { useId, type ReactElement, type ReactNode } from 'react';
import { Switch } from '@base-ui/react/switch';
import { Button, type ButtonAction } from '../button/button';
import { savedNote } from '../../../styles/saved-note.css';
import { toggleStyles } from '../toggle/toggle.css';
import { settingRowStyles } from './setting-row.css';

type SettingRowBase = {
  title: ReactNode;
  /** A sentence saying what the setting does. */
  description?: ReactNode;
};

export type SettingRowProps = SettingRowBase &
  (
    | {
        checked: boolean;
        onCheckedChange: (checked: boolean) => void;
        /** For a setting the viewer cannot change. The whole row dims. */
        disabled?: boolean;
        /**
         * For a setting that is saved as it changes: a note such as "Saved!" just before the
         * switch, for a moment each time `at` changes. `at: 0` shows nothing yet.
         */
        saved?: { label: ReactNode; at: number };
        action?: never;
      }
    | {
        /** A small button in the switch's place, for a line that starts something instead. */
        action?: ButtonAction;
        checked?: never;
        onCheckedChange?: never;
        disabled?: never;
        saved?: never;
      }
  );

/**
 * A setting on its own line: a title, a description and a switch that takes effect at once. The
 * whole row is the click target. Given an action instead, the row holds a small button and only
 * the button is clicked. Stack rows without a gap; each draws the rule under it.
 */
export function SettingRow(props: SettingRowProps): ReactElement {
  const { title, description } = props;
  const id = useId();
  const titleId = `${id}-title`;
  const descriptionId = `${id}-description`;

  const text = (
    <span className={settingRowStyles.text}>
      <span id={titleId} className={settingRowStyles.title}>
        {title}
      </span>
      {description === undefined ? null : (
        <span id={descriptionId} className={settingRowStyles.description}>
          {description}
        </span>
      )}
    </span>
  );

  if (props.checked === undefined) {
    const { action } = props;
    return (
      <div className={settingRowStyles.actionRow}>
        {text}
        {action ? (
          <span className={settingRowStyles.action}>
            <Button
              size="sm"
              variant={action.variant ?? 'secondary'}
              icon={action.icon}
              disabled={action.disabled}
              onClick={action.onClick}
            >
              {action.label}
            </Button>
          </span>
        ) : null}
      </div>
    );
  }

  const { checked, onCheckedChange, disabled = false, saved } = props;
  return (
    <label className={settingRowStyles.row} {...(disabled ? { 'data-disabled': '' } : {})}>
      {text}
      {saved && saved.at > 0 ? (
        <span key={saved.at} className={savedNote} role="status">
          {saved.label}
        </span>
      ) : null}
      <Switch.Root
        checked={checked}
        onCheckedChange={next => onCheckedChange(next)}
        disabled={disabled}
        aria-labelledby={titleId}
        aria-describedby={description === undefined ? undefined : descriptionId}
        className={settingRowStyles.toggle}
      >
        <Switch.Thumb className={toggleStyles.knob} />
      </Switch.Root>
    </label>
  );
}
