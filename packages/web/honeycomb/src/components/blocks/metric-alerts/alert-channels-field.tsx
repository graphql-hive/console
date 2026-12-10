import type { ReactElement, ReactNode } from 'react';
import { Checkbox, Link, type LinkProps } from '@graphql-hive/honeycomb-primitives';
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

function AlertChannelOption({
  channel,
  checked,
  disabled,
  onCheckedChange,
}: {
  channel: AlertChannel;
  checked: boolean;
  disabled: boolean;
  onCheckedChange: (checked: boolean) => void;
}): ReactElement {
  return (
    <li>
      <label className={styles.option}>
        <Checkbox checked={checked} disabled={disabled} onCheckedChange={onCheckedChange} />
        {channel.name}
        <span className={styles.optionKind}>{channel.kind}</span>
      </label>
    </li>
  );
}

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
    <div className={styles.picker}>
      {channels.length === 0 ? (
        <p className={styles.pickerNote}>{labels.empty}</p>
      ) : (
        <>
          <ul className={styles.options}>
            {channels.map(channel => (
              <AlertChannelOption
                key={channel.id}
                channel={channel}
                checked={value.includes(channel.id)}
                disabled={disabled}
                onCheckedChange={checked =>
                  onValueChange(
                    checked ? [...value, channel.id] : value.filter(id => id !== channel.id),
                  )
                }
              />
            ))}
          </ul>
          <p className={styles.pickerNote}>{labels.note}</p>
        </>
      )}
      <Link kind="internal" {...link} />
    </div>
  );
}
