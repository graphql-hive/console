import type { ReactElement, ReactNode } from 'react';
import { Input } from '@graphql-hive/honeycomb-primitives';
import { Field } from '../field/field';
import { Form } from '../form/form';

export type CreateTargetFormProps = {
  /** The slug as typed. */
  value: string;
  onValueChange: (value: string) => void;
  /** The server's message for the slug, under the field. */
  slugError?: ReactNode;
  /** The request failed for a reason that isn't the slug. */
  error?: ReactNode;
  /** The request is on its way: the button reads `labels.submitting` and can't be pressed. */
  busy?: boolean;
  /** Whether the slug is good enough to send. The button is off until it is. */
  valid: boolean;
  onSubmit: () => void;
  onCancel: () => void;
  labels: {
    title: ReactNode;
    description: ReactNode;
    slug: string;
    slugPlaceholder: string;
    slugHelp: ReactNode;
    cancel: string;
    submit: string;
    submitting: string;
  };
};

/** Figma's CreateTargetForm: a slug, which is all a target needs. It goes under New target. */
export function CreateTargetForm({
  value,
  onValueChange,
  slugError,
  error,
  busy = false,
  valid,
  onSubmit,
  onCancel,
  labels,
}: CreateTargetFormProps): ReactElement {
  return (
    <Form
      title={labels.title}
      description={labels.description}
      error={error}
      actions={[
        { label: labels.cancel, variant: 'secondary', onClick: onCancel },
        {
          submit: true,
          label: busy ? labels.submitting : labels.submit,
          disabled: busy || !valid,
        },
      ]}
      onSubmit={onSubmit}
    >
      <Field label={labels.slug} help={labels.slugHelp} error={slugError}>
        <Input
          name="slug"
          placeholder={labels.slugPlaceholder}
          spellCheck={false}
          autoComplete="off"
          value={value}
          readOnly={busy}
          onChange={event => onValueChange(event.currentTarget.value)}
        />
      </Field>
    </Form>
  );
}
