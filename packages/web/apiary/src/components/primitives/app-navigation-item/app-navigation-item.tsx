import type { RecipeVariants } from '../../../theme';
import { scope } from '../../../theme/scope';
import type { IconButtonProps } from '../icon-button/icon-button';
import { IconButton } from '../icon-button/icon-button';
import { Icon } from '../icon/icon';
import { appNavigationItemClass } from './app-navigation-item.css';

export type AppNavigationItemProps = {
  active: Pick<NonNullable<RecipeVariants<typeof appNavigationItemClass>>, 'active'>['active'];
  icon: IconButtonProps;
  orientation: Pick<
    NonNullable<RecipeVariants<typeof appNavigationItemClass>>,
    'orientation'
  >['orientation'];
  text: string;
};

export const AppNavigationItem = ({ active, icon, orientation, text }: AppNavigationItemProps) => {
  return (
    <div {...scope} className={appNavigationItemClass({ active, orientation })}>
      {orientation === 'horizontal' ? <Icon name={icon.name} /> : <IconButton {...icon} />}
      {text}
    </div>
  );
};
