import { forwardRef, type ReactNode } from 'react';
import { Button as BaseButton } from '@base-ui/react/button';
import { Icon, type IconName } from '../icon/icon';
import * as styles from './dropdown-button.css';

export type DropdownButtonProps = Omit<BaseButton.Props, 'className' | 'style' | 'children'> & {
  /**
   * Figma's `style`. `raised` floats on the page background; `inset` is for a white surface such
   * as a Card or a panel, where `raised` would disappear.
   */
  variant?: 'raised' | 'inset';
  size?: 'md' | 'sm';
  /** An icon before the label. */
  icon?: IconName;
  /** The label: what is picked, or what the menu holds. */
  children: ReactNode;
};

/**
 * The trigger of a menu or a select: a label and a caret. Pass it to `Menu` as its `trigger`, and
 * it shows its open state while the menu is showing.
 */
export const DropdownButton = forwardRef<HTMLElement, DropdownButtonProps>(function DropdownButton(
  { variant = 'raised', size = 'md', icon, children, ...rest },
  ref,
) {
  return (
    <BaseButton ref={ref} {...rest} className={styles.button({ variant, size })}>
      {icon ? (
        <span className={styles.icon}>
          <Icon name={icon} size={size === 'md' ? 16 : 14} />
        </span>
      ) : null}
      <span className={styles.label}>{children}</span>
      <span className={styles.caret}>
        <Icon name="caret-down" size={size === 'md' ? 14 : 12} />
      </span>
    </BaseButton>
  );
});
