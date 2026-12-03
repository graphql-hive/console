import { forwardRef, type ReactNode } from 'react';
import { Button as BaseButton } from '@base-ui/react/button';
import { Icon, type IconName } from '../icon/icon';
import { KeyCombo } from '../kbd/kbd';
import * as styles from './button.css';

type Shared = Omit<BaseButton.Props, 'className' | 'style' | 'children'> & {
  /** One `primary` per view. `danger` is for destructive actions. */
  variant?: 'primary' | 'soft' | 'secondary' | 'ghost' | 'danger';
};

type LabelButtonProps = Shared & {
  iconOnly?: false;
  size?: 'md' | 'sm';
  /** A 16px icon before the label, in the label's colour. */
  icon?: IconName;
  /** The keys that trigger this button, shown as keycaps after the label. */
  shortcut?: readonly string[];
  children: ReactNode;
};

type IconOnlyButtonProps = Shared & {
  iconOnly: true;
  /** `xs` is for tight places and is drawn for `ghost` only. */
  size?: 'md' | 'sm' | 'xs';
  icon: IconName;
  /** What the button does, for assistive technology. An icon alone says nothing. */
  label: string;
};

export type ButtonProps = LabelButtonProps | IconOnlyButtonProps;

/**
 * A button. Disabled is the resting look at half opacity; pass `focusableWhenDisabled` and pair
 * it with a tooltip that says why.
 */
export const Button = forwardRef<HTMLElement, ButtonProps>(function Button(props, ref) {
  if (props.iconOnly) {
    const { variant = 'secondary', size = 'md', iconOnly: _, icon, label, ...rest } = props;
    return (
      <BaseButton
        ref={ref}
        {...rest}
        className={styles.button({ variant, size, iconOnly: true })}
        aria-label={label}
      >
        <Icon name={icon} />
      </BaseButton>
    );
  }

  const {
    variant = 'secondary',
    size = 'md',
    iconOnly: _,
    icon,
    shortcut,
    children,
    ...rest
  } = props;
  return (
    <BaseButton ref={ref} {...rest} className={styles.button({ variant, size, iconOnly: false })}>
      {icon ? <Icon name={icon} /> : null}
      {children}
      {shortcut ? <KeyCombo keys={shortcut} size={size} /> : null}
    </BaseButton>
  );
});
