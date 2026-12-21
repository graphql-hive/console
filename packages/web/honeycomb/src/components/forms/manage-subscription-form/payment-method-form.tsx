import type { ReactElement, ReactNode } from 'react';
import { Form } from '@graphql-hive/honeycomb-primitives';
import { CardField, type CardFieldProps } from './card-field';

export type PaymentMethodFormProps = {
  card: CardFieldProps;
  /** What went wrong with saving it, and what the organization still pays with. */
  error?: ReactNode;
  /** The card is being saved: both buttons wait. */
  busy?: boolean;
  labels: {
    cancel: string;
    /** "Save card". */
    submit: string;
    /** The button while it saves: "Saving…" */
    saving: string;
  };
  onCancel: () => void;
  onSubmit: () => void;
};

/** Figma's Change payment method: one card field, for the dialog that replaces the card on file. */
export function PaymentMethodForm({
  card,
  error,
  busy = false,
  labels,
  onCancel,
  onSubmit,
}: PaymentMethodFormProps): ReactElement {
  return (
    <Form
      error={error}
      onSubmit={() => {
        if (!busy) {
          onSubmit();
        }
      }}
      actions={[
        { label: labels.cancel, variant: 'secondary', disabled: busy, onClick: onCancel },
        { label: busy ? labels.saving : labels.submit, submit: true, disabled: busy },
      ]}
    >
      <CardField {...card} />
    </Form>
  );
}
