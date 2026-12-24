import { forwardRef, type ReactElement } from 'react';
import { Button as BaseButton } from '@base-ui/react/button';
import { Menu, type MenuItems } from '../../floating/menu/menu';
import { Icon, type IconName } from '../../foundations/icon/icon';
import { Button, type LabelButtonProps } from './button';
import { buttonStyles } from './button.css';

export type ButtonSplit = {
  /** What the second target does, for assistive technology. */
  label: string;
  /** A 12px icon, a caret by default. */
  icon?: IconName;
  /** Menu rows. The segment opens them in a Menu under the button's end. */
  items?: MenuItems;
  /** For a segment that does something other than open a menu. */
  onClick?: () => void;
};

export type SplitButtonProps = LabelButtonProps & {
  /** The second click target at the end, usually a menu of other ways to do the same thing. */
  split: ButtonSplit;
};

/** A button with a second click target at its end. The label is the main action. */
export const SplitButton = forwardRef<HTMLElement, SplitButtonProps>(function SplitButton(
  { split, ...button },
  ref,
) {
  const { variant = 'secondary', size = 'md', disabled } = button;

  const segment: ReactElement<Record<string, unknown>> = (
    <BaseButton
      className={buttonStyles.segment({ variant, size })}
      aria-label={split.label}
      disabled={disabled}
      onClick={split.onClick ? () => split.onClick?.() : undefined}
    >
      <Icon name={split.icon ?? 'caret-down'} size={12} />
    </BaseButton>
  );

  return (
    <span className={buttonStyles.split}>
      <Button ref={ref} {...button} />
      {split.items ? <Menu trigger={segment} align="end" items={split.items} /> : segment}
    </span>
  );
});
