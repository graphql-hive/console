import { recipe } from '@vanilla-extract/recipes';
import { layered } from '../../../styles/layered';
import { gapVariants } from '../../../styles/space';
import { resetStyles } from '../../../styles/reset.css';

export const rowStyles = {
  row: recipe({
    base: [resetStyles.box, layered({ display: 'flex' })],
    variants: {
      gap: gapVariants(),
      align: {
        center: layered({ alignItems: 'center' }),
        start: layered({ alignItems: 'flex-start' }),
        baseline: layered({ alignItems: 'baseline' }),
        stretch: {},
      },
      wrap: { true: layered({ flexWrap: 'wrap' }) },
    },
    defaultVariants: { align: 'center' },
  }),
};
