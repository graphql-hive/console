import { forwardRef, type ReactNode } from 'react';
import { Button as BaseButton } from '@base-ui/react/button';
import { Menu, type MenuItems, type MenuProps } from '../../floating/menu/menu';
import { Icon, type IconName } from '../../foundations/icon/icon';
import { dropdownButtonStyles } from './dropdown-button.css';

export type DropdownButtonProps = Omit<BaseButton.Props, 'className' | 'style' | 'children'> & {
  /**
   * Figma's `style`. `raised` floats on the page background; `inset` is for a white surface such
   * as a Card or a panel, where `raised` would disappear.
   */
  variant?: 'raised' | 'inset';
  size?: 'md' | 'sm';
  /** An icon before the label. */
  icon?: IconName;
  /** The rows of the menu the button opens. Leave it out to use the button as another floating element's trigger. */
  items?: MenuItems;
  /** Which edge of the button the menu lines up with. */
  align?: MenuProps['align'];
  /** The label: what is picked, or what the menu holds. */
  children: ReactNode;
};

/**
 * A label and a caret that opens a menu of `items`. It shows its open state while the menu is
 * showing.
 */
export const DropdownButton = forwardRef<HTMLElement, DropdownButtonProps>(function DropdownButton(
  { variant = 'raised', size = 'md', icon, items, align = 'start', children, ...rest },
  ref,
) {
  const button = (
    <BaseButton ref={ref} {...rest} className={dropdownButtonStyles.button({ variant, size })}>
      {icon ? (
        <span className={dropdownButtonStyles.icon}>
          <Icon name={icon} size={size === 'md' ? 16 : 14} />
        </span>
      ) : null}
      <span className={dropdownButtonStyles.label}>{children}</span>
      <span className={dropdownButtonStyles.caret}>
        <Icon name="caret-down" size={size === 'md' ? 14 : 12} />
      </span>
    </BaseButton>
  );

  return items ? <Menu trigger={button} align={align} items={items} /> : button;
});
