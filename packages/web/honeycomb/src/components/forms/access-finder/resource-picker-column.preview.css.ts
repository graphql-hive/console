import { vars } from '@graphql-hive/design-tokens';
import { style } from '@vanilla-extract/css';

export const resourcePickerPreviewStyles = {
  // The room the finder gives its list in Figma.
  frame: style({
    width: '21.25rem',
    height: '16rem',
    borderRadius: vars.radius.lg,
    background: vars.bg.surface,
    boxShadow: vars.shadow.card,
  }),
};
