import type { ReactElement, ReactNode } from 'react';
import { CheckboxList, Link, Stack, type LinkProps } from '@graphql-hive/honeycomb-primitives';
import type { AlertChannel } from './alert-sends-to';
import { metricAlertsStyles as styles } from './metric-alerts.css';

export type AlertChannelsFieldProps = {
  /** Every channel the project can use. With none, `labels.empty` takes the list's place. */
  channels: readonly AlertChannel[];
  /** The `id`s of the ticked channels. */
  value: readonly string[];
  onValueChange: (value: string[]) => void;
  /** To the notification channels, under the list. */
  link: LinkProps;
  disabled?: boolean;
  labels: {
    /** Under the list: what an alert with no channel does. */
    note: ReactNode;
    /** When the project can use no channel. */
    empty: ReactNode;
  };
};

/** The channels an alert sends to, each a tick, on the alert form's Who hears about it. */
export function AlertChannelsField({
  channels,
  value,
  onValueChange,
  link,
  disabled = false,
  labels,
}: AlertChannelsFieldProps): ReactElement {
  return (
    <Stack gap={4} align="start">
      {channels.length === 0 ? (
        <p className={styles.pickerNote}>{labels.empty}</p>
      ) : (
        <>
          <CheckboxList
            density="dense"
            options={channels.map(channel => ({
              value: channel.id,
              label: channel.name,
              detail: channel.kind,
            }))}
            value={value}
            onValueChange={onValueChange}
            disabled={disabled}
          />
          <p className={styles.pickerNote}>{labels.note}</p>
        </>
      )}
      <Link kind="internal" {...link} />
    </Stack>
  );
}
