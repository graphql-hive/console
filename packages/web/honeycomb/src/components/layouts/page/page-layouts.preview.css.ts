import { styleVariants } from '@vanilla-extract/css';

export const layoutsPreviewStyles = {
  /** Stand-ins for what a block holds: a chart, a card. */
  stand: styleVariants({
    chart: { height: '15rem' },
    card: { height: '6rem' },
  }),
};
