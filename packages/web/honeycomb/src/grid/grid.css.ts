import { recipe } from '@vanilla-extract/recipes';
import { gapVariants } from '../styles/space';
import * as layers from '../styles/layers.css';
import * as reset from '../styles/reset.css';

const columns = (count: number) => ({
  '@layer': { [layers.components]: { gridTemplateColumns: `repeat(${count}, minmax(0, 1fr))` } },
});

export const grid = recipe({
  base: [reset.box, { '@layer': { [layers.components]: { display: 'grid' } } }],
  variants: {
    columns: { 2: columns(2), 3: columns(3), 4: columns(4) },
    gap: gapVariants([4, 6, 8]),
  },
});
