import { recipe } from '@vanilla-extract/recipes';
import { gapVariants } from '../../../styles/space';
import { layersStyles } from '../../../styles/layers.css';
import { resetStyles } from '../../../styles/reset.css';

export const rowStyles = {
  row: recipe({
    base: [
      resetStyles.box,
      { '@layer': { [layersStyles.components]: { display: 'flex', alignItems: 'center' } } },
    ],
    variants: { gap: gapVariants() },
  }),
};
