import { recipe } from '@vanilla-extract/recipes';
import { layered } from '../../../styles/layered';
import { gapVariants } from '../../../styles/space';
import { resetStyles } from '../../../styles/reset.css';

export const stackStyles = {
  stack: recipe({
    base: [resetStyles.box, layered({ display: 'flex', flexDirection: 'column' })],
    variants: {
      gap: gapVariants(),
      align: { stretch: {}, start: layered({ alignItems: 'flex-start' }) },
    },
  }),
};
