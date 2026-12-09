import type { ReactElement, ReactNode } from 'react';
import { Input, Link } from '@graphql-hive/honeycomb-primitives';
import { Scroller } from '../../layouts/scroll-area/scroll-area';
import { Field } from '../field/field';
import { Form } from '../form/form';
import { MultiSelect, type MultiSelectProps } from '../select/multi-select';
import { Select, type SelectOption } from '../select/select';
import { ChannelTest, type ChannelTestProps } from './channel-test';
import { channelFormStyles as styles } from './channel-form.css';

type ChannelFormText = {
  label: string;
  value: string;
  onValueChange: (value: string) => void;
  placeholder?: string;
  help?: ReactNode;
  /** Why it was turned down. It takes the help line's place. */
  error?: ReactNode;
};

type ChannelFormLink = { label: string; href: string };

export type ChannelFormProps = {
  name: ChannelFormText;
  type: {
    label: string;
    value?: string;
    onValueChange: (value: string) => void;
    options: readonly SelectOption[];
    placeholder?: string;
    /** For a channel that exists: its type can't change, because its deliveries are kept by it. */
    readOnly?: boolean;
    /** Why the picked type can't be used yet: "acme isn't connected to Slack yet." */
    help?: ReactNode;
    /** The way to fix that, in a new tab: "Connect Slack". */
    link?: ChannelFormLink;
  };
  /**
   * Where the picked type sends: an endpoint, or a Slack channel. Leave it out until a type is
   * picked, and for a type that can't be used yet.
   */
  destination?: ChannelFormText & {
    /** The field was left, which is when the app checks it. */
    onBlur?: () => void;
    /** Where to get one, in a new tab: "Set up a Discord webhook". */
    link?: ChannelFormLink;
  };
  /** Tries the destination before the channel is saved. It comes and goes with `destination`. */
  test?: ChannelTestProps;
  /** Which projects' alerts can use the channel. It comes and goes with `destination`. */
  projects?: Omit<MultiSelectProps, 'aria-label'> & { label: string; help?: ReactNode };
  /** What went wrong with saving it. Everything typed stays in place. */
  error?: ReactNode;
  /** The channel is being saved: both buttons wait. */
  busy?: boolean;
  /** For a form that can't be saved as it stands: no type yet, or a field with an error. */
  submitDisabled?: boolean;
  labels: {
    cancel: string;
    /** "Create channel", or "Save" for a channel that exists. */
    submit: string;
    /** The button while it saves: "Creating…" */
    saving: string;
  };
  onCancel: () => void;
  onSubmit: () => void;
};

/**
 * Figma's ChannelForm: a name and a type, then where that type sends, a test and the projects that
 * can use it. New channel and Edit are this form with their own wording. It fills its sheet.
 */
export function ChannelForm({
  name,
  type,
  destination,
  test,
  projects,
  error,
  busy = false,
  submitDisabled = false,
  labels,
  onCancel,
  onSubmit,
}: ChannelFormProps): ReactElement {
  const picked = type.options.find(option => option.value === type.value);
  return (
    <Form
      fill
      error={error}
      onSubmit={() => {
        if (!busy && !submitDisabled) {
          onSubmit();
        }
      }}
      actions={[
        { label: labels.cancel, variant: 'secondary', disabled: busy, onClick: onCancel },
        {
          label: busy ? labels.saving : labels.submit,
          submit: true,
          disabled: busy || submitDisabled,
        },
      ]}
    >
      <Scroller className={styles.scroll} focusable={false}>
        <div className={styles.fields}>
          <Field label={name.label} help={name.help} error={name.error}>
            <Input
              value={name.value}
              placeholder={name.placeholder}
              onChange={event => name.onValueChange(event.currentTarget.value)}
            />
          </Field>
          <Field label={type.label} help={type.help}>
            {type.readOnly ? (
              <Input readOnly value={picked?.label ?? ''} />
            ) : (
              <Select
                aria-label={type.label}
                value={type.value}
                onValueChange={type.onValueChange}
                options={type.options}
                placeholder={type.placeholder}
              />
            )}
          </Field>
          {type.link ? (
            <span className={styles.link}>
              <Link kind="external" href={type.link.href} target="_blank" rel="noreferrer">
                {type.link.label}
              </Link>
            </span>
          ) : null}
          {destination ? (
            <Field label={destination.label} help={destination.help} error={destination.error}>
              <Input
                spellCheck={false}
                invalid={destination.error ? true : undefined}
                value={destination.value}
                placeholder={destination.placeholder}
                onChange={event => destination.onValueChange(event.currentTarget.value)}
                onBlur={destination.onBlur}
              />
            </Field>
          ) : null}
          {destination?.link ? (
            <span className={styles.link}>
              <Link kind="external" href={destination.link.href} target="_blank" rel="noreferrer">
                {destination.link.label}
              </Link>
            </span>
          ) : null}
          {test ? <ChannelTest {...test} /> : null}
          {projects ? (
            <Field label={projects.label} help={projects.help}>
              <MultiSelect {...projects} aria-label={projects.label} />
            </Field>
          ) : null}
        </div>
      </Scroller>
    </Form>
  );
}
