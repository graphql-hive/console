import { forwardRef } from 'react';
import { Input as BaseInput } from '@base-ui/react/input';
import { Icon, type IconName } from '../icon/icon';
import { inputStyles } from './input.css';

export type InputProps = Omit<BaseInput.Props, 'className' | 'style' | 'render'> & {
  /** Marks the value as wrong. Inside a Field with an `error`, this is set for you. */
  invalid?: boolean;
  /** A 16px icon at the end of the field. */
  trailingIcon?: IconName;
};

/** A one-line text input. Give it a label by putting it in a Field. */
export const Input = forwardRef<HTMLElement, InputProps>(function Input(
  { invalid, trailingIcon, ...rest },
  ref,
) {
  return (
    <span className={inputStyles.field({ lines: 'one' })}>
      <BaseInput
        ref={ref}
        {...rest}
        className={inputStyles.control}
        aria-invalid={invalid || undefined}
      />
      {trailingIcon ? <Icon name={trailingIcon} /> : null}
    </span>
  );
});
