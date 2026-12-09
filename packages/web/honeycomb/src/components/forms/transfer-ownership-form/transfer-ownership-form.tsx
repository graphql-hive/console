import type { ReactElement, ReactNode } from 'react';
import { Input } from '@graphql-hive/honeycomb-primitives';
import { Field } from '../field/field';
import { Form } from '../form/form';
import { Select, type SelectOption } from '../select/select';

export type TransferOwnershipFormProps = {
  /** Leave both out where the dialog around the form already says them. */
  title?: ReactNode;
  description?: ReactNode;
  /** Who the organization goes to. Each option is a member: "Mira Patel · mira@example.com". */
  owner: {
    label: string;
    value?: string;
    onValueChange(value: string): void;
    options: readonly SelectOption[];
    placeholder?: string;
    help?: ReactNode;
  };
  /** The organization's slug, typed out, before the button works. */
  confirm: {
    label: string;
    value: string;
    onValueChange: (value: string) => void;
    /** What has to be typed. */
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
 * Hands the organization to another member: pick them, then type the organization's slug. Opened
 * from organization Settings, and from a member's row with that member picked.
 */
export function TransferOwnershipForm({
  title,
  description,
  owner,
  confirm,
  error,
  busy = false,
  labels,
  onCancel,
  onSubmit,
}: TransferOwnershipFormProps): ReactElement {
  const ready = owner.value !== undefined && confirm.value === confirm.expected;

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
      <Field label={owner.label} help={owner.help}>
        <Select
          aria-label={owner.label}
          value={owner.value}
          onValueChange={owner.onValueChange}
          options={owner.options}
          placeholder={owner.placeholder}
        />
      </Field>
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
