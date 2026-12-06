import { vars } from '@graphql-hive/design-tokens';
import { style } from '@vanilla-extract/css';

export const dropdownButtonPreviewStyles = {
  // A white surface, where the inset style belongs.
  surface: style({
    padding: vars.space[4],
    borderRadius: vars.radius.lg,
    background: vars.bg.surface,
  }),

  narrow: style({ width: '10rem' }),
};
