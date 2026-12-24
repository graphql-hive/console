import { forwardRef, type ComponentPropsWithoutRef, type Ref } from 'react';
import { Input as BaseInput } from '@base-ui/react/input';
import { inputStyles } from '../input/input.css';

export type TextareaProps = Omit<ComponentPropsWithoutRef<'textarea'>, 'className' | 'style'> & {
  /** Marks the value as wrong. Inside a Field with an `error`, this is set for you. */
  invalid?: boolean;
};

/** A multi-line text input, 88px tall unless `rows` asks for more. */
export const Textarea = forwardRef<HTMLTextAreaElement, TextareaProps>(function Textarea(
  { invalid, ...rest },
  ref,
) {
  return (
    <span className={inputStyles.field({ lines: 'many' })}>
      <BaseInput
        // Base UI types the control as an input. The props go on it, not on the rendered element,
        // so a controlled value stays controlled.
        {...(rest as BaseInput.Props)}
        ref={ref as Ref<HTMLElement>}
        render={<textarea />}
        className={inputStyles.control}
        aria-invalid={invalid || undefined}
      />
    </span>
  );
});
