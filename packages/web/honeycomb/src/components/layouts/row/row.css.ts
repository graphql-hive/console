import { layersStyles } from '@graphql-hive/honeycomb-primitives/styles/layers.css';
import { resetStyles } from '@graphql-hive/honeycomb-primitives/styles/reset.css';
import { recipe } from '@vanilla-extract/recipes';
import { gapVariants } from '../../../styles/space';

export const rowStyles = {
  row: recipe({
    base: [
      resetStyles.box,
      { '@layer': { [layersStyles.components]: { display: 'flex', alignItems: 'center' } } },
    ],
    variants: { gap: gapVariants() },
  }),
};
