import type { ReactElement, ReactNode } from 'react';
import { Input } from '@graphql-hive/honeycomb-primitives';
import { Field } from '../field/field';
import { Form } from '../form/form';

export type ConfirmFormProps = {
  /** Leave both out where the dialog around the form already says them. */
  title?: ReactNode;
  description?: ReactNode;
  /** What has to be typed out before the button works, such as the organization's slug. */
  confirm: {
    label: string;
    value: string;
    onValueChange: (value: string) => void;
    expected: string;
  };
  /** What went wrong with the request. */
  error?: ReactNode;
  busy?: boolean;
  labels: { cancel: string; submit: string };
  onCancel: () => void;
  onSubmit: () => void;
};

/**
 * Figma's Delete organization confirmation: something that can't be undone, armed by typing a
 * name out.
 */
export function ConfirmForm({
  title,
  description,
  confirm,
  error,
  busy = false,
  labels,
  onCancel,
  onSubmit,
}: ConfirmFormProps): ReactElement {
  const ready = confirm.value === confirm.expected;

  return (
    <Form
      title={title}
      description={description}
      error={error}
      onSubmit={() => {
        if (ready && !busy) {
          onSubmit();
        }
      }}
      actions={[
        { label: labels.cancel, variant: 'secondary', onClick: onCancel },
        { label: labels.submit, submit: true, variant: 'danger', disabled: !ready || busy },
      ]}
    >
      <Field label={confirm.label}>
        <Input
          spellCheck={false}
          autoComplete="off"
          value={confirm.value}
          onChange={event => confirm.onValueChange(event.currentTarget.value)}
        />
      </Field>
    </Form>
  );
}
