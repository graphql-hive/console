import type { ReactElement, ReactNode } from 'react';
import { Input } from '@graphql-hive/honeycomb-primitives';
import { Field } from '../field/field';
import { Form } from '../form/form';
import { RoleAccessFields, type RoleAccessProps } from './role-access-fields';

type Shared = RoleAccessProps & {
  /** Leave both out where the dialog or sheet around the form already says them. */
  title?: ReactNode;
  description?: ReactNode;
  /** What went wrong with the request. */
  error?: ReactNode;
  /** The request is on its way: the buttons wait. */
  busy?: boolean;
  labels: { cancel: string; submit: string };
  onCancel: () => void;
  onSubmit: () => void;
};

export type MemberRoleFormProps = Shared;

/**
 * Gives a role and says where it applies: Change role on a member, and Add a role on a group. The
 * host holds the values and the AccessFinder's state.
 */
export function MemberRoleForm({
  title,
  description,
  error,
  busy = false,
  labels,
  onCancel,
  onSubmit,
  ...fields
}: MemberRoleFormProps): ReactElement {
  return (
    <Form
      title={title}
      description={description}
      error={error}
      onSubmit={onSubmit}
      actions={[
        { label: labels.cancel, variant: 'secondary', onClick: onCancel },
        { label: labels.submit, submit: true, disabled: busy || fields.role.value === undefined },
      ]}
    >
      <RoleAccessFields {...fields} />
    </Form>
  );
}

export type InviteFormProps = Shared & {
  email: {
    label: string;
    value: string;
    onValueChange: (value: string) => void;
    placeholder?: string;
    error?: ReactNode;
  };
};

/** Invites someone by email with a role and where it applies. It goes in a Sheet. */
export function InviteForm({
  title,
  description,
  error,
  busy = false,
  labels,
  onCancel,
  onSubmit,
  email,
  ...fields
}: InviteFormProps): ReactElement {
  return (
    <Form
      title={title}
      description={description}
      error={error}
      onSubmit={onSubmit}
      actions={[
        { label: labels.cancel, variant: 'secondary', onClick: onCancel },
        { label: labels.submit, submit: true, disabled: busy },
      ]}
    >
      <Field label={email.label} error={email.error}>
        <Input
          type="email"
          autoComplete="off"
          value={email.value}
          placeholder={email.placeholder}
          onChange={event => email.onValueChange(event.currentTarget.value)}
        />
      </Field>
      <RoleAccessFields {...fields} />
    </Form>
  );
}
