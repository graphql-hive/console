import type { ReactElement, ReactNode } from 'react';
import { Input, SegmentedControl, Textarea } from '@graphql-hive/honeycomb-primitives';
import { Scroller } from '@graphql-hive/honeycomb-primitives/scroller';
import { Field } from '../field/field';
import { Form } from '../form/form';
import { newTicketFormStyles as styles } from './new-ticket-form.css';

type NewTicketText = {
  label: string;
  value: string;
  onValueChange: (value: string) => void;
  placeholder?: string;
  /** Why it was turned down, shown when the form is sent. */
  error?: ReactNode;
};

export type NewTicketFormProps = {
  priority: {
    label: string;
    value: string;
    onValueChange: (value: string) => void;
    options: readonly { value: string; label: string }[];
    /** What the chosen priority means. */
    help?: ReactNode;
  };
  subject: NewTicketText;
  description: NewTicketText;
  /**
   * The page and the error ID someone arrived from, sent with the ticket unless cleared. Leave it
   * out when the form was opened from the list.
   */
  where?: Omit<NewTicketText, 'error'> & { help?: ReactNode };
  /** What went wrong with sending it. Everything typed stays in place. */
  error?: ReactNode;
  /** The ticket is on its way: both buttons wait. */
  busy?: boolean;
  labels: {
    cancel: string;
    submit: string;
    /** The button while the ticket is sent: "Sending…" */
    sending: string;
  };
  onCancel: () => void;
  onSubmit: () => void;
};

/** Figma's NewTicketForm: a priority, a subject and a description. It fills the sheet it sits in. */
export function NewTicketForm({
  priority,
  subject,
  description,
  where,
  error,
  busy = false,
  labels,
  onCancel,
  onSubmit,
}: NewTicketFormProps): ReactElement {
  return (
    <Form
      fill
      error={error}
      onSubmit={() => {
        if (!busy) {
          onSubmit();
        }
      }}
      actions={[
        { label: labels.cancel, variant: 'secondary', disabled: busy, onClick: onCancel },
        { label: busy ? labels.sending : labels.submit, submit: true, disabled: busy },
      ]}
    >
      <Scroller className={styles.scroll} focusable={false}>
        <div className={styles.fields}>
          <Field label={priority.label} help={priority.help}>
            <span className={styles.priority}>
              <SegmentedControl
                aria-label={priority.label}
                value={priority.value}
                onValueChange={priority.onValueChange}
                options={priority.options}
              />
            </span>
          </Field>
          <Field label={subject.label} error={subject.error}>
            <Input
              value={subject.value}
              placeholder={subject.placeholder}
              onChange={event => subject.onValueChange(event.currentTarget.value)}
            />
          </Field>
          <Field label={description.label} error={description.error}>
            <Textarea
              value={description.value}
              placeholder={description.placeholder}
              onChange={event => description.onValueChange(event.currentTarget.value)}
            />
          </Field>
          {where ? (
            <Field label={where.label} help={where.help}>
              <Input
                spellCheck={false}
                value={where.value}
                placeholder={where.placeholder}
                onChange={event => where.onValueChange(event.currentTarget.value)}
              />
            </Field>
          ) : null}
        </div>
      </Scroller>
    </Form>
  );
}
