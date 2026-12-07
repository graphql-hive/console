import { vars } from '@graphql-hive/design-tokens';
import { style } from '@vanilla-extract/css';

export const blockPreviewStyles = {
  // The width of a Wide page, so blocks take the columns they would on a screen.
  page: style({
    display: 'flex',
    flexDirection: 'column',
    gap: vars.space[12],
    width: '100%',
    maxWidth: '85rem',
    marginInline: 'auto',
    padding: vars.space[8],
    color: vars.text.primary,
  }),
};
