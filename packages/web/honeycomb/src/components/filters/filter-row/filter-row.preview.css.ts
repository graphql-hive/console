import { vars } from '@graphql-hive/design-tokens';
import { style } from '@vanilla-extract/css';

export const filterRowPreviewStyles = {
  page: style({
    display: 'flex',
    flexDirection: 'column',
    gap: vars.space[6],
    padding: vars.space[8],
    color: vars.text.primary,
  }),
  squeezed: style({ width: '20rem' }),
  // Stands in for a FilterMenu or a FilterPanel until they are built.
  panel: style({ width: '15rem', padding: vars.space[4] }),
};
