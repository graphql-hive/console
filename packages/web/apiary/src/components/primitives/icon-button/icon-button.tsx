import { forwardRef } from 'react';
import type { RecipeVariants } from '../../../theme';
import { scope } from '../../../theme/scope';
import { Icon, type IconNames } from '../icon/icon';
import type { TooltipProps } from '../tooltip/tooltip';
import { Tooltip } from '../tooltip/tooltip';
import { iconButtonClass } from './icon-button.css';

type IconButtonVariants = RecipeVariants<typeof iconButtonClass>;

export type IconButtonProps = IconButtonVariants & {
  action?: () => void;
  /**
   * label used as aria-label
   */
  label: string;
  name: IconNames;
  tabIndex?: number;
  tooltipOptions?: {
    side: TooltipProps['side'];
  };
};

export const IconButton = forwardRef<HTMLButtonElement, IconButtonProps>(function IconButton(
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

const Component = forwardRef<
  HTMLButtonElement,
  IconButtonProps & React.ButtonHTMLAttributes<HTMLButtonElement>
>(function Component(
  {
    action,
    ghost = false,
    name,
    rotate,
    size = 'small',
    state,
    label,
    tabIndex = 0,
    onClick,
    ...props
  },
  ref,
) {
  return (
    <button
      {...props}
      className={iconButtonClass({
        ghost,
        rotate,
        size,
        state,
      })}
      aria-label={label}
      disabled={state === 'disabled'}
      // Compose any injected handler (e.g. a Base UI trigger opening a popover)
      // with our own action so neither is dropped.
      onClick={event => {
        onClick?.(event);
        action?.();
      }}
      ref={ref}
      tabIndex={tabIndex}
    >
      <Icon name={name} size={size === 'large' ? 'large' : 'medium'} />
    </button>
  );
});
