import { layersStyles } from '@graphql-hive/honeycomb-primitives/styles/layers.css';
import { resetStyles } from '@graphql-hive/honeycomb-primitives/styles/reset.css';
import { recipe } from '@vanilla-extract/recipes';
import { gapVariants } from '../../../styles/space';

export const stackStyles = {
  stack: recipe({
    base: [
      resetStyles.box,
      { '@layer': { [layersStyles.components]: { display: 'flex', flexDirection: 'column' } } },
    ],
    variants: { gap: gapVariants() },
  }),
};
