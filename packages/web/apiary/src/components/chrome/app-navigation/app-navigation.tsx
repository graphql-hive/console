import type { RecipeVariants } from '../../../theme';
import { scope } from '../../../theme/scope';
import { AppNavigationItem } from '../../primitives/app-navigation-item/app-navigation-item';
import { IconButton } from '../../primitives/icon-button/icon-button';
import { Separator } from '../../primitives/separator/separator';
import { appNavigationStyles } from './app-navigation.css';

export type AppNavigationProps = {
  orientation: Pick<
    NonNullable<RecipeVariants<typeof appNavigationStyles.container>>,
    'orientation'
  >['orientation'];
};

export const AppNavigation = ({ orientation }: AppNavigationProps) => {
  return (
    <div {...scope} className={appNavigationStyles.container({ orientation })}>
      <IconButton ghost name="GraphQL" size="large" state="highlight" label="GraphQL" />
      <Separator orientation={orientation === 'horizontal' ? 'vertical' : 'horizontal'} />
      <div className={appNavigationStyles.list({ orientation })}>
        <AppNavigationItem
          active
          icon={{
            ghost: true,
            name: 'Compass',
            size: orientation === 'horizontal' ? 'small' : 'large',
            state: 'active',
            label: 'Compass',
          }}
          orientation={orientation}
          text="IDE"
        />
        <AppNavigationItem
          active={false}
          icon={{
            ghost: true,
            name: 'BookOpenText',
            size: orientation === 'horizontal' ? 'small' : 'large',
            label: 'BookOpenText',
          }}
          orientation={orientation}
          text="Reference"
        />
        <AppNavigationItem
          active={false}
          icon={{
            ghost: true,
            name: 'Code',
            size: orientation === 'horizontal' ? 'small' : 'large',
            label: 'Code',
          }}
          orientation={orientation}
          text="SDL"
        />
      </div>
    </div>
  );
};
