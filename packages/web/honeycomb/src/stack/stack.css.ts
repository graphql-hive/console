import { recipe } from '@vanilla-extract/recipes';
import { gapVariants } from '../styles/space';
import * as layers from '../styles/layers.css';
import * as reset from '../styles/reset.css';

export const stack = recipe({
  base: [
    reset.box,
    { '@layer': { [layers.components]: { display: 'flex', flexDirection: 'column' } } },
  ],
  variants: { gap: gapVariants() },
});
