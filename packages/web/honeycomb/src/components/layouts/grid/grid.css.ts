import { layersStyles } from '@graphql-hive/honeycomb-primitives/styles/layers.css';
import { resetStyles } from '@graphql-hive/honeycomb-primitives/styles/reset.css';
import { recipe } from '@vanilla-extract/recipes';
import { gapVariants } from '../../../styles/space';

const columns = (count: number) => ({
  '@layer': {
    [layersStyles.components]: { gridTemplateColumns: `repeat(${count}, minmax(0, 1fr))` },
  },
});

export const gridStyles = {
  grid: recipe({
    base: [resetStyles.box, { '@layer': { [layersStyles.components]: { display: 'grid' } } }],
    variants: {
      columns: { 2: columns(2), 3: columns(3), 4: columns(4) },
      gap: gapVariants([4, 6, 8]),
    },
  }),
};
