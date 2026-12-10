import type { ReactElement, ReactNode } from 'react';
import { Textarea } from '@graphql-hive/honeycomb-primitives';
import { Field } from '../field/field';
import { Form } from '../form/form';

export type StageChangeFormProps = {
  /** The comment saved with the stage change. It can stay empty. */
  comment: string;
  onCommentChange: (comment: string) => void;
  /** `danger` for a step that closes the proposal, such as Cancel proposal. */
  tone?: 'default' | 'danger';
  /** What went wrong with the request. */
  error?: ReactNode;
  busy?: boolean;
  onCancel: () => void;
  onSubmit: () => void;
  labels: {
    /** The question: "Approve this proposal?" */
    title: string;
    /** Where the proposal goes: "It moves to Awaiting implementation." */
    description: ReactNode;
    /** "Comment (optional)". */
    comment: string;
    /** In the empty comment field: "Why is this safe to ship?" */
    placeholder?: string;
    /** "Cancel", or "Keep it" where Cancel is the step itself. */
    cancel: string;
    /** The step: "Approve". */
    submit: string;
  };
};

/**
 * Figma's stage change popover, under a proposal's stage action: confirms one step and takes an
 * optional comment that is saved with it. Every step uses it with its own title and button, and
 * so does approving a failed check.
 */
export function StageChangeForm({
  comment,
  onCommentChange,
  tone = 'default',
  error,
  busy = false,
  onCancel,
  onSubmit,
  labels,
}: StageChangeFormProps): ReactElement {
  return (
    <Form
      title={labels.title}
      description={labels.description}
      error={error}
      actions={[
        { label: labels.cancel, variant: 'secondary', onClick: onCancel },
        {
          submit: true,
          label: labels.submit,
          variant: tone === 'danger' ? 'danger' : 'primary',
          disabled: busy,
        },
      ]}
      onSubmit={() => {
        if (!busy) {
          onSubmit();
        }
      }}
    >
      <Field label={labels.comment}>
        <Textarea
          name="comment"
          placeholder={labels.placeholder}
          value={comment}
          readOnly={busy}
          onChange={event => onCommentChange(event.currentTarget.value)}
        />
      </Field>
    </Form>
  );
}
