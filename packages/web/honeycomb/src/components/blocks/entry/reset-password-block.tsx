import type { ReactElement, ReactNode } from 'react';
import type { LinkAction } from '@graphql-hive/honeycomb-primitives';
import { EntryForm } from './entry-form';

export type ResetPasswordBlockProps = {
  /** `email` asks where to send the reset link. `password` takes the new password, from that link. */
  step: 'email' | 'password';
  value: string;
  onValueChange: (value: string) => void;
  error?: ReactNode;
  /** The request is on its way: the button reads `labels.submitting` and nothing can be sent. */
  busy?: boolean;
  onSubmit: () => void;
  /** The link back: "Back to login". */
  back?: LinkAction;
  /** The wording of the step shown. */
  labels: {
    title: ReactNode;
    description: ReactNode;
    field: string;
    placeholder?: string;
    submit: ReactNode;
    submitting: ReactNode;
  };
};

/**
 * Figma's Reset password block, as a form: ask for the email, then take the new password. Its
 * email sent state has no form and is an `EntryNoticeBlock`.
 */
export function ResetPasswordBlock({
  step,
  value,
  onValueChange,
  error,
  busy,
  onSubmit,
  back,
  labels,
}: ResetPasswordBlockProps): ReactElement {
  return (
    <EntryForm
      title={labels.title}
      description={labels.description}
      fields={[
        {
          name: step,
          label: labels.field,
          type: step,
          placeholder: labels.placeholder,
          autoComplete: step === 'email' ? 'email' : 'new-password',
          value,
          onValueChange,
          error,
        },
      ]}
      submit={{ label: labels.submit, busyLabel: labels.submitting }}
      busy={busy}
      onSubmit={onSubmit}
      link={back}
    />
  );
}
