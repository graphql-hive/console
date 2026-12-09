import type { ReactElement, ReactNode } from 'react';
import { Checkbox, Input } from '@graphql-hive/honeycomb-primitives';
import { Field } from '../field/field';
import { Form } from '../form/form';
import { tokenFormStyles as styles } from './token-form.css';

export type TokenCreatedFormProps = {
  /** Leave both out where the dialog around the form already says them. */
  title?: ReactNode;
  description?: ReactNode;
  /** The token's name as the field's label, and the whole token, shown this once. */
  token: { label: string; value: string };
  /** The person ticked that they have copied it. Done waits for this. */
  copied: boolean;
  onCopiedChange: (copied: boolean) => void;
  labels: {
    /** Beside the checkbox: "I have copied this token". */
    acknowledge: string;
    copy: string;
    done: string;
  };
  /** Copy token was pressed. The app copies it; that doesn't tick the box. */
  onCopy: () => void;
  onDone: () => void;
};

/**
 * A new token, shown once. It goes in a Dialog with `dismissible={false}`: the only way on is to
 * tick that the token was copied and press Done.
 */
export function TokenCreatedForm({
  title,
  description,
  token,
  copied,
  onCopiedChange,
  labels,
  onCopy,
  onDone,
}: TokenCreatedFormProps): ReactElement {
  return (
    <Form
      title={title}
      description={description}
      onSubmit={() => (copied ? onDone() : undefined)}
      actions={[
        { label: labels.copy, variant: 'secondary', onClick: onCopy },
        { label: labels.done, submit: true, disabled: !copied },
      ]}
    >
      <Field label={token.label}>
        <Input readOnly value={token.value} />
      </Field>
      <label className={styles.acknowledge}>
        <Checkbox checked={copied} onCheckedChange={next => onCopiedChange(next)} />
        {labels.acknowledge}
      </label>
    </Form>
  );
}
