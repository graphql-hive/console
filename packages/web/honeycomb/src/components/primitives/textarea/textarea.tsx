import { forwardRef, type ComponentPropsWithoutRef } from 'react';
import { Input as BaseInput } from '@base-ui/react/input';
import { inputStyles } from '../input/input.css';

export type TextareaProps = Omit<ComponentPropsWithoutRef<'textarea'>, 'className' | 'style'> & {
  /** Marks the value as wrong. Inside a Field with an `error`, this is set for you. */
  invalid?: boolean;
};

/** A multi-line text input, 88px tall unless `rows` asks for more. */
export const Textarea = forwardRef<HTMLElement, TextareaProps>(function Textarea(
  { invalid, ...rest },
  ref,
) {
  return (
    <span className={inputStyles.field({ lines: 'many' })}>
      <BaseInput
        ref={ref}
        render={<textarea {...rest} />}
        className={inputStyles.control}
        aria-invalid={invalid || undefined}
      />
    </span>
  );
});
