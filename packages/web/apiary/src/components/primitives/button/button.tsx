import { forwardRef } from 'react';
import type { RecipeVariants } from '../../../theme';
import { scope } from '../../../theme/scope';
import { Icon, type IconNames } from '../icon/icon';
import type { TooltipProps } from '../tooltip/tooltip';
import { Tooltip } from '../tooltip/tooltip';
import { buttonClass } from './button.css';

type ButtonVariants = RecipeVariants<typeof buttonClass>;

export type ButtonProps = ButtonVariants & {
  action?: () => void;
  /**
   * label used as aria-label
   */
  label: string;
  text: string;
  /**
   * if passed will utitize a tooltip with these settings
   */
  tooltipOptions?: {
    side: TooltipProps['side'];
  };
  /**
   * if passed will include a mini icon on the left
   */
  withLeftIcon?: IconNames;
};

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(function Button(
  { tooltipOptions, ...restProps },
  ref,
) {
  if (tooltipOptions) {
    return (
      <Tooltip
        content={restProps.label}
        side={tooltipOptions.side}
        trigger={<Component {...scope} {...restProps} ref={ref} />}
      />
    );
  }
  return <Component {...scope} {...restProps} ref={ref} />;
});

const Component = forwardRef<HTMLButtonElement, ButtonProps>(function Component(
  { action, ghost, label, state, text, withLeftIcon, ...props },
  ref,
) {
  return (
    <button
      {...props}
      className={buttonClass({
        ghost,
        state,
      })}
      aria-label={label}
      disabled={state === 'disabled'}
      onClick={action}
      ref={ref}
    >
      {withLeftIcon && <Icon name={withLeftIcon} size="small" />}
      {text}
    </button>
  );
});
