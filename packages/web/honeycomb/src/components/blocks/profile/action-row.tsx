import type { ReactElement, ReactNode } from 'react';
import { Button, type ButtonAction } from '@graphql-hive/honeycomb-primitives';
import { profileStyles } from './profile.css';

export type ActionRowProps = {
  title: ReactNode;
  description?: ReactNode;
  action?: ButtonAction;
};

/** A line built like a SettingRow, with a small button in the switch's place. */
export function ActionRow({ title, description, action }: ActionRowProps): ReactElement {
  return (
    <div className={profileStyles.actionRow}>
      <span className={profileStyles.rowText}>
        <span className={profileStyles.rowTitle}>{title}</span>
        {description === undefined ? null : (
          <span className={profileStyles.rowDescription}>{description}</span>
        )}
      </span>
      {action ? (
        <span className={profileStyles.rowAction}>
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
