import { recipe } from '@vanilla-extract/recipes';
import { gapVariants } from '../../../styles/space';
import { layersStyles } from '../../../styles/layers.css';
import { resetStyles } from '../../../styles/reset.css';

export const stackStyles = {
  stack: recipe({
    base: [
      resetStyles.box,
      { '@layer': { [layersStyles.components]: { display: 'flex', flexDirection: 'column' } } },
    ],
    variants: { gap: gapVariants() },
  }),
};
