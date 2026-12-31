import { forwardRef, type Ref } from 'react';
import { Input as BaseInput } from '@base-ui/react/input';
import { Icon, type IconName } from '../../foundations/icon/icon';
import { inputStyles } from './input.css';

export type InputProps = Omit<BaseInput.Props, 'className' | 'style' | 'render' | 'size'> & {
  /** `sm` is 24px tall, for dense rows such as a form inside a popover or a name edited in place. */
  size?: 'md' | 'sm';
  /** Shows the value in the code font, for identifiers and literal values. */
  code?: boolean;
  /** Marks the value as wrong. Inside a Field with an `error`, this is set for you. */
  invalid?: boolean;
  /** A 16px icon at the end of the field. */
  trailingIcon?: IconName;
  /** An icon button at the end of the field, such as one that opens a calendar. */
  trailingAction?: { icon: IconName; label: string; onClick: () => void; pressed?: boolean };
};

/** A one-line text input. Give it a label by putting it in a Field. */
export const Input = forwardRef<HTMLInputElement, InputProps>(function Input(
  { size = 'md', code = false, invalid, trailingIcon, trailingAction, ...rest },
  ref,
) {
  return (
    <span className={inputStyles.field({ lines: 'one', size })}>
      <BaseInput
        ref={ref as Ref<HTMLElement>}
        {...rest}
        className={[
          inputStyles.control,
          code ? inputStyles.code[size] : size === 'sm' ? inputStyles.small : '',
        ].join(' ')}
        aria-invalid={invalid || undefined}
      />
      {trailingIcon ? <Icon name={trailingIcon} /> : null}
      {trailingAction ? (
        <button
          type="button"
          className={inputStyles.action}
          aria-label={trailingAction.label}
          aria-pressed={trailingAction.pressed}
          onClick={trailingAction.onClick}
        >
          <Icon name={trailingAction.icon} />
        </button>
      ) : null}
    </span>
  );
});
