import { vars } from '@graphql-hive/design-tokens';
import { style } from '@vanilla-extract/css';
import { layered } from '../../../styles/layered';
import { resetStyles } from '../../../styles/reset.css';

const column = {
  display: 'flex',
  flexDirection: 'column',
  gap: vars.space[0.5],
} as const;

export const filterMenuStyles = {
  // Figma draws the menu 240px wide with its 8px padding, which the popover brings.
  list: style([resetStyles.box, layered({ ...column, width: '14rem', maxWidth: '100%' })]),

  nested: style([resetStyles.box, layered({ ...column, minWidth: '12rem' })]),

  /** A menu row drawn on a button or a link. */
  button: style(layered({ width: '100%', textAlign: 'start', textDecoration: 'none' })),
};
