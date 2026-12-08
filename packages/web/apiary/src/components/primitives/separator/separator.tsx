import type { RecipeVariants } from '../../../theme';
import { scope } from '../../../theme/scope';
import { separatorClass } from './separator.css';

export type SeparatorProps = {
  orientation: Pick<
    NonNullable<RecipeVariants<typeof separatorClass>>,
    'orientation'
  >['orientation'];
};

export const Separator = ({ orientation }: SeparatorProps) => {
  return <span {...scope} className={separatorClass({ orientation })} />;
};
