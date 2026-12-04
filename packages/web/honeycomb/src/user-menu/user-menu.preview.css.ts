import { vars } from '@graphql-hive/design-tokens';
import { style } from '@vanilla-extract/css';

// Room on both sides: the menu opens toward the start, its submenus toward the end.
export const stage = style({ display: 'flex', paddingInlineStart: '18rem' });

export const avatar = style({
  display: 'flex',
  padding: 0,
  border: 0,
  borderRadius: vars.radius.full,
  background: 'none',
  cursor: 'pointer',
});
