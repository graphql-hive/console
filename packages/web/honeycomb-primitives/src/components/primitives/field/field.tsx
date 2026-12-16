import { useId, useMemo, type ReactElement, type ReactNode } from 'react';
import { Field as BaseField } from '@base-ui/react/field';
import { Tooltip } from '../../floating/tooltip/tooltip';
import { Icon } from '../../foundations/icon/icon';
import { ActionLink, type LinkAction } from '../link/link';
import { FieldMessageContext } from './field-message';
import { fieldStyles } from './field.css';

export type FieldProps = {
  label: ReactNode;
  /** A longer explanation of the label, in a tip on an info icon beside it. `label` names the icon. */
  labelHelp?: { label: string; text: ReactNode };
  /** A link at the end of the label's line, such as "Forgot your password?". */
  labelLink?: LinkAction;
  /** One line under the control that says what goes here. */
  help?: ReactNode;
  /** Replaces the help line and marks the control inside as invalid. */
  error?: ReactNode;
  /** The control: an Input, a Textarea, or anything else that should line up with them. */
  children: ReactNode;
};

/** One field in a form: a label, a control and a help line, wired together for assistive technology. */
export function Field({
  label,
  labelHelp,
  labelLink,
  help,
  error,
  children,
}: FieldProps): ReactElement {
  const messageId = useId();
  const invalid = !!error;
  const message = useMemo(
    () => (error || help ? { id: messageId, invalid } : undefined),
    [error, help, messageId, invalid],
  );
  const fieldLabel = <BaseField.Label className={fieldStyles.label}>{label}</BaseField.Label>;

  return (
    <BaseField.Root className={fieldStyles.field} invalid={invalid}>
      {labelHelp || labelLink ? (
        <div className={fieldStyles.labelRow}>
          {fieldLabel}
          {labelHelp ? (
            <Tooltip content={labelHelp.text} describes>
              <button type="button" className={fieldStyles.labelHelp} aria-label={labelHelp.label}>
                <Icon name="info" size={12} />
              </button>
            </Tooltip>
          ) : null}
          {labelLink ? (
            <span className={fieldStyles.labelLink}>
              <ActionLink kind="inline" action={labelLink} />
            </span>
          ) : null}
        </div>
      ) : (
        fieldLabel
      )}
      <FieldMessageContext.Provider value={message}>{children}</FieldMessageContext.Provider>
      {error ? (
        <BaseField.Error id={messageId} className={fieldStyles.error} match>
          {error}
        </BaseField.Error>
      ) : help ? (
        <BaseField.Description id={messageId} className={fieldStyles.help}>
          {help}
        </BaseField.Description>
      ) : null}
    </BaseField.Root>
  );
}
