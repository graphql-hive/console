import type { ReactElement, ReactNode } from 'react';
import { Checkbox, Link, type LinkAction } from '@graphql-hive/honeycomb-primitives';
import { Form } from '../form/form';
import { schemaNotificationsFormStyles as styles } from './schema-notifications-form.css';

export type SchemaNotificationsChannel = {
  id: string;
  name: string;
  /** Its type, and anything wrong with it: "Slack", "Webhook, failing since 16 Nov". */
  note?: ReactNode;
};

export type SchemaNotificationsFormProps = {
  /** Every channel this project can use. With none, the form says so and only closes. */
  channels: readonly SchemaNotificationsChannel[];
  /** The `id`s of the ticked channels. */
  value: readonly string[];
  onValueChange: (value: string[]) => void;
  /** Where channels are made and shared with projects: "Notification channels". */
  link: LinkAction;
  /** What went wrong with saving. The ticks stay as they are. */
  error?: ReactNode;
  busy?: boolean;
  onCancel: () => void;
  onSubmit: () => void;
  labels: {
    title: string;
    /** When the messages are sent. */
    description: ReactNode;
    /** In place of the description when the project can't use any channel. */
    empty: ReactNode;
    cancel: string;
    save: string;
    /** The only button when there is nothing to choose: "Close". */
    close: string;
  };
};

function ChannelOption({
  channel,
  checked,
  disabled,
  onCheckedChange,
}: {
  channel: SchemaNotificationsChannel;
  checked: boolean;
  disabled: boolean;
  onCheckedChange: (checked: boolean) => void;
}): ReactElement {
  return (
    <li>
      <label className={styles.channel}>
        <Checkbox checked={checked} disabled={disabled} onCheckedChange={onCheckedChange} />
        {channel.name}
        {channel.note ? <span className={styles.note}>{channel.note}</span> : null}
      </label>
    </li>
  );
}

/**
 * Figma's SchemaNotificationsForm, under Choose channels: ticks the channels that hear about a
 * target's schema changes. A project that can use no channel gets a way to make one instead.
 */
export function SchemaNotificationsForm({
  channels,
  value,
  onValueChange,
  link,
  error,
  busy = false,
  onCancel,
  onSubmit,
  labels,
}: SchemaNotificationsFormProps): ReactElement {
  const none = channels.length === 0;
  const { label: linkLabel, ...linkProps } = link;
  return (
    <Form
      title={labels.title}
      description={none ? labels.empty : labels.description}
      error={error}
      actions={
        none
          ? [{ label: labels.close, variant: 'secondary', onClick: onCancel }]
          : [
              { label: labels.cancel, variant: 'secondary', disabled: busy, onClick: onCancel },
              { submit: true, label: labels.save, disabled: busy },
            ]
      }
      onSubmit={() => {
        if (!busy && !none) {
          onSubmit();
        }
      }}
    >
      {none ? null : (
        <ul className={styles.channels}>
          {channels.map(channel => (
            <ChannelOption
              key={channel.id}
              channel={channel}
              checked={value.includes(channel.id)}
              disabled={busy}
              onCheckedChange={checked =>
                onValueChange(
                  checked ? [...value, channel.id] : value.filter(other => other !== channel.id),
                )
              }
            />
          ))}
        </ul>
      )}
      <span className={styles.link}>
        <Link kind="internal" {...linkProps}>
          {linkLabel}
        </Link>
      </span>
    </Form>
  );
}
