import { vars } from '@graphql-hive/design-tokens';
import { style, styleVariants } from '@vanilla-extract/css';

export const layoutsPreviewStyles = {
  /** Stand-ins for what a block holds: a chart, a card. */
  stand: styleVariants({
    chart: { height: '15rem' },
    card: { height: '6rem' },
  }),

  index: style({
    display: 'flex',
    flexDirection: 'column',
    gap: vars.space[1],
    margin: 0,
    padding: 0,
    listStyle: 'none',
  }),
};
