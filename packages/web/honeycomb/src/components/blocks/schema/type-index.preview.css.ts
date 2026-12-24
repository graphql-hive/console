import { vars } from '@graphql-hive/design-tokens';
import { style } from '@vanilla-extract/css';

export const typeIndexPreviewStyles = {
  rail: style({
    width: '17rem',
    height: '40rem',
    margin: vars.space[6],
    overflowY: 'auto',
  }),
};
