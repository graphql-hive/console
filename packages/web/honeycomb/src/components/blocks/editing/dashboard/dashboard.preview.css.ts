import { vars } from '@graphql-hive/design-tokens';
import { style } from '@vanilla-extract/css';

export const dashboardPreviewStyles = {
  page: style({
    boxSizing: 'border-box',
    display: 'flex',
    // From the top, so the blocks stay put when the Add tile comes and goes.
    alignSelf: 'flex-start',
    width: '100%',
    flexDirection: 'column',
    gap: vars.space[8],
    padding: vars.space[8],
    color: vars.text.primary,
  }),
  controls: style({ display: 'flex', justifyContent: 'end', gap: vars.space[2] }),
  narrow: style({ width: '40rem', maxWidth: '100%' }),
};
