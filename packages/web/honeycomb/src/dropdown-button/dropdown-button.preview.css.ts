import { vars } from '@graphql-hive/design-tokens';
import { style } from '@vanilla-extract/css';

// A white surface, where the inset style belongs.
const surface = style({
  padding: vars.space[4],
  borderRadius: vars.radius.lg,
  background: vars.bg.surface,
});

const narrow = style({ width: '10rem' });

export const dropdownButtonPreviewStyles = { surface, narrow };
