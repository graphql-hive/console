import { typography, vars } from '@graphql-hive/design-tokens';
import { style } from '@vanilla-extract/css';

export const card = style({
  ...typography.body,
  display: 'grid',
  gap: vars.space[2],
  maxWidth: '22rem',
  padding: vars.space[5],
  borderRadius: vars.radius.lg,
  background: vars.bg.surface,
  boxShadow: vars.shadow.card,
  color: vars.text.primary,
});

export const title = style({
  ...typography.heading,
  margin: 0,
});

export const note = style({
  margin: 0,
  color: vars.text.secondary,
});

export const swatch = style({
  width: vars.space[8],
  height: vars.space[8],
  borderRadius: vars.radius.md,
  background: vars.fill.primary,
  boxShadow: `inset 0 0 0 1px ${vars.fill.primaryEdge}`,
});
