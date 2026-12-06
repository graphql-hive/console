import { forwardRef } from 'react';
import { Checkbox as BaseCheckbox } from '@base-ui/react/checkbox';
import { checkboxStyles } from './checkbox.css';

export type CheckboxProps = Omit<
  BaseCheckbox.Root.Props,
  'className' | 'style' | 'children' | 'render'
>;

/** A checkbox on its own. Give it a visible label beside it, or an `aria-label`. */
export const Checkbox = forwardRef<HTMLElement, CheckboxProps>(function Checkbox(props, ref) {
  return (
    <BaseCheckbox.Root ref={ref} {...props} className={checkboxStyles.checkbox}>
      <BaseCheckbox.Indicator
        keepMounted
        render={
          <svg className={checkboxStyles.tick} viewBox="0 0 16 16" aria-hidden>
            <path className={checkboxStyles.tickPath} d="M4 8L7 11L12 5" pathLength={1} />
          </svg>
        }
      />
    </BaseCheckbox.Root>
  );
});
