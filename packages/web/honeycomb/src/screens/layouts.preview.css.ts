import { vars } from '@graphql-hive/design-tokens';
import { style, styleVariants } from '@vanilla-extract/css';

/** Stand-ins for what a block holds: a stat, a chart, a table. */
const stand = styleVariants({
  stat: { height: '4rem' },
  chart: { height: '15rem' },
  table: { height: '20rem' },
  card: { height: '6rem' },
});

const index = style({
  display: 'flex',
  flexDirection: 'column',
  gap: vars.space[1],
  margin: 0,
  padding: 0,
  listStyle: 'none',
});

export const layoutsPreviewStyles = { stand, index };
