import { vars } from '@graphql-hive/design-tokens';
import { style } from '@vanilla-extract/css';

// A white surface, where the inset style belongs.
export const surface = style({
  padding: vars.space[4],
  borderRadius: vars.radius.lg,
  background: vars.bg.surface,
});

export const narrow = style({ width: '10rem' });
