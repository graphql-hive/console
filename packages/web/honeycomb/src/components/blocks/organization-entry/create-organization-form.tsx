import type { ReactElement, ReactNode } from 'react';
import { Card, Input } from '@graphql-hive/honeycomb-primitives';
import { Field } from '../../forms/field/field';
import { Form } from '../../forms/form/form';
import { organizationEntryStyles as styles } from './organization-entry.css';

export type CreateOrganizationFormProps = {
  /** The slug typed so far. The button is off while it is empty. */
  value: string;
  onValueChange: (value: string) => void;
  /** What is wrong with the slug, under the field: "An organization already uses the-guild." */
  slugError?: ReactNode;
  /** The request failed for another reason, over the field. */
  error?: ReactNode;
  /** The request is on its way: the button reads `labels.submitting` and can't be pressed. */
  busy?: boolean;
  onSubmit: () => void;
  /** Leave it out for a person's first organization, where there is nowhere to go back to. */
  cancel?: { label: string; onClick: () => void };
  /** A line under the card, such as where to go with an invitation. */
  note?: ReactNode;
  labels: {
    title: ReactNode;
    description: ReactNode;
    slug: string;
    slugPlaceholder: string;
    slugHelp: ReactNode;
    submit: string;
    submitting: string;
  };
};

/**
 * Figma's CreateOrganizationForm. Its `run = first` is the form with a `note` and no `cancel`;
 * `run = extra` has a `cancel` and its own wording.
 */
export function CreateOrganizationForm({
  value,
  onValueChange,
  slugError,
  error,
  busy = false,
  onSubmit,
  cancel,
  note,
  labels,
}: CreateOrganizationFormProps): ReactElement {
  return (
    <div className={styles.block}>
      <div className={styles.card}>
        <Card>
          <div className={styles.body}>
            <Form
              title={labels.title}
              description={labels.description}
              error={error}
              actions={[
                ...(cancel ? [{ ...cancel, variant: 'secondary' as const }] : []),
                {
                  submit: true,
                  label: busy ? labels.submitting : labels.submit,
                  disabled: busy || value === '',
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
          </div>
        </Card>
      </div>
      {note ? <p className={styles.note}>{note}</p> : null}
    </div>
  );
}
