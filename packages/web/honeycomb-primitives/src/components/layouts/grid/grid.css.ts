import { recipe } from '@vanilla-extract/recipes';
import { layered } from '../../../styles/layered';
import { gapVariants } from '../../../styles/space';
import { resetStyles } from '../../../styles/reset.css';

const columns = (count: number) =>
  layered({ gridTemplateColumns: `repeat(${count}, minmax(0, 1fr))` });

export const gridStyles = {
  grid: recipe({
    base: [resetStyles.box, layered({ display: 'grid' })],
    variants: {
      columns: { 2: columns(2), 3: columns(3), 4: columns(4) },
      gap: gapVariants([3, 4, 6, 8]),
      align: { stretch: {}, start: layered({ alignItems: 'start' }) },
    },
  }),
};
