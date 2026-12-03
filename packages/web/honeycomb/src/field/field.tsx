import type { ReactElement, ReactNode } from 'react';
import { Field as BaseField } from '@base-ui/react/field';
import * as styles from './field.css';

export type FieldProps = {
  label: ReactNode;
  /** One line under the control that says what goes here. */
  help?: ReactNode;
  /** Replaces the help line and marks the control inside as invalid. */
  error?: ReactNode;
  /** The control: an Input, a Textarea, or anything else that should line up with them. */
  children: ReactNode;
};

/** One field in a form: a label, a control and a help line, wired together for assistive technology. */
export function Field({ label, help, error, children }: FieldProps): ReactElement {
  return (
    <BaseField.Root className={styles.field} invalid={!!error}>
      <BaseField.Label className={styles.label}>{label}</BaseField.Label>
      {children}
      {error ? (
        <BaseField.Error className={styles.error} match>
          {error}
        </BaseField.Error>
      ) : help ? (
        <BaseField.Description className={styles.help}>{help}</BaseField.Description>
      ) : null}
    </BaseField.Root>
  );
}
