import { forwardRef, type ReactElement, type ReactNode } from 'react';
import { Button as BaseButton } from '@base-ui/react/button';
import { Icon, type IconName } from '../icon/icon';
import { KeyCombo } from '../kbd/kbd';
import { Menu, type MenuItems } from '../menu/menu';
import * as styles from './button.css';

type Shared = Omit<BaseButton.Props, 'className' | 'style' | 'children'> & {
  /** One `primary` per view. `danger` is for destructive actions. */
  variant?: 'primary' | 'soft' | 'secondary' | 'ghost' | 'danger';
};

export type ButtonSplit = {
  /** What the second target does, for assistive technology. */
  label: string;
  /** A 12px icon, a caret by default. */
  icon?: IconName;
  /** Menu rows. The segment opens them in a Menu under the button's end. */
  items?: MenuItems;
  /** Menu rows as elements. `items` replaces this. */
  menu?: ReactNode;
  /** For a segment that does something other than open a menu. */
  onClick?: () => void;
};

type LabelButtonProps = Shared & {
  iconOnly?: false;
  size?: 'md' | 'sm';
  /** A 16px icon before the label, in the label's color. */
  icon?: IconName;
  /** The keys that trigger this button, shown as keycaps after the label. */
  shortcut?: readonly string[];
  /** Adds a second click target at the end, usually a menu of other ways to do the same thing. */
  split?: ButtonSplit;
  children: ReactNode;
};

type IconOnlyButtonProps = Shared & {
  iconOnly: true;
  /** `xs` is for tight places and is drawn for `ghost` only. */
  size?: 'md' | 'sm' | 'xs';
  icon: IconName;
  /** What the button does, for assistive technology. An icon alone says nothing. */
  label: string;
  /** Marks unseen activity. Say so in `label` too, such as "Activity, 3 new". */
  dot?: boolean;
};

export type ButtonProps = LabelButtonProps | IconOnlyButtonProps;

/** A button given as data, for a component that draws its own buttons. */
export type ButtonAction = {
  label: ReactNode;
  onClick: () => void;
  variant?: Shared['variant'];
  icon?: IconName;
  disabled?: boolean;
};

/**
 * A button. Disabled is the resting look at half opacity; pass `focusableWhenDisabled` and pair
 * it with a tooltip that says why.
 */
export const Button = forwardRef<HTMLElement, ButtonProps>(function Button(props, ref) {
  if (props.iconOnly) {
    const { variant = 'secondary', size = 'md', iconOnly: _, icon, label, dot, ...rest } = props;
    return (
      <BaseButton
        ref={ref}
        {...rest}
        className={styles.button({ variant, size, iconOnly: true })}
        aria-label={label}
      >
        {dot ? (
          <span className={styles.iconWrap}>
            <Icon name={icon} />
            <span className={styles.dot} />
          </span>
        ) : (
          <Icon name={icon} />
        )}
      </BaseButton>
    );
  }

  const {
    variant = 'secondary',
    size = 'md',
    iconOnly: _,
    icon,
    shortcut,
    split,
    children,
    ...rest
  } = props;
  const button = (
    <BaseButton ref={ref} {...rest} className={styles.button({ variant, size, iconOnly: false })}>
      {icon ? <Icon name={icon} /> : null}
      {children}
      {shortcut ? <KeyCombo keys={shortcut} size={size} /> : null}
    </BaseButton>
  );

  if (!split) {
    return button;
  }

  const segment: ReactElement<Record<string, unknown>> = (
    <BaseButton
      className={styles.segment({ variant, size })}
      aria-label={split.label}
      disabled={rest.disabled}
      onClick={split.onClick ? () => split.onClick?.() : undefined}
    >
      <Icon name={split.icon ?? 'caret-down'} size={12} />
    </BaseButton>
  );

  return (
    <span className={styles.split}>
      {button}
      {split.items || split.menu ? (
        <Menu trigger={segment} align="end" items={split.items}>
          {split.menu}
        </Menu>
      ) : (
        segment
      )}
    </span>
  );
});
