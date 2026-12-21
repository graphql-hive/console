import { vars } from '@graphql-hive/design-tokens';
import { style } from '@vanilla-extract/css';

export const tablePreviewStyles = {
  // The table is 972px wide.
  frame: style({ width: '60.75rem', maxWidth: '100%' }),
  narrow: style({ width: '35rem', maxWidth: '100%' }),
  field: style({
    display: 'flex',
    flexDirection: 'column',
    gap: vars.space[3],
    width: '29.625rem',
    maxWidth: '100%',
  }),
  affected: style({ width: '39.625rem', maxWidth: '100%' }),
  panel: style({ padding: vars.space[3] }),
  search: style({ width: '20rem', maxWidth: '100%', marginBlockEnd: vars.space[3] }),
};
