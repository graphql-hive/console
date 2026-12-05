import { typography, vars } from '@graphql-hive/design-tokens';
import { style } from '@vanilla-extract/css';

export const page = style({
  ...typography.body,
  display: 'grid',
  gap: vars.space[6],
  padding: vars.space[8],
  color: vars.text.primary,
});

export const group = style({
  display: 'grid',
  gap: vars.space[2],
});

export const groupTitle = style({
  ...typography.overline,
  margin: 0,
  color: vars.text.secondary,
});

export const rows = style({
  display: 'grid',
  maxWidth: '44rem',
  borderRadius: vars.radius.lg,
  background: vars.bg.surface,
  boxShadow: vars.shadow.card,
});

export const row = style({
  display: 'grid',
  gridTemplateColumns: `${vars.space[10]} minmax(0, 1fr) auto`,
  alignItems: 'center',
  gap: vars.space[4],
  padding: `${vars.space[3]} ${vars.space[4]}`,
  selectors: {
    '& + &': { borderTop: `1px solid ${vars.border.subtle}` },
  },
});

export const colorRows = style([rows, { maxWidth: '60rem' }]);

export const colorRow = style({
  display: 'grid',
  gap: vars.space[3],
  padding: vars.space[4],
  selectors: {
    '& + &': { borderTop: `1px solid ${vars.border.subtle}` },
  },
});

export const colorHead = style({
  display: 'grid',
  gridTemplateColumns: 'minmax(0, 1fr) auto',
  alignItems: 'baseline',
  gap: `${vars.space[1]} ${vars.space[4]}`,
});

export const colorDescription = style({
  ...typography.bodyDense,
  gridColumn: '1 / -1',
  maxWidth: '44rem',
  margin: 0,
  color: vars.text.secondary,
});

export const colorCode = style({
  ...typography.codeSmall,
  gridColumn: '1 / -1',
  color: vars.text.tertiary,
});

export const colorThemes = style({
  display: 'grid',
  gridTemplateColumns: 'repeat(auto-fit, minmax(19rem, 1fr))',
  gap: vars.space[4],
});

export const colorTheme = style({
  display: 'grid',
  gridTemplateColumns: `${vars.space[10]} minmax(0, 1fr)`,
  alignItems: 'start',
  gap: vars.space[3],
});

export const colorFacts = style({
  ...typography.codeSmall,
  display: 'grid',
  gridTemplateColumns: 'auto minmax(0, 1fr)',
  gap: `${vars.space[0.5]} ${vars.space[3]}`,
  margin: 0,
});

export const colorFactLabel = style({
  color: vars.text.tertiary,
});

export const colorFact = style({
  margin: 0,
  overflowWrap: 'anywhere',
});

export const swatch = style({
  width: vars.space[10],
  height: vars.space[8],
  borderRadius: vars.radius.sm,
  boxShadow: `inset 0 0 0 1px ${vars.border.default}`,
});

export const name = style({
  ...typography.code,
});

export const value = style({
  ...typography.codeSmall,
  color: vars.text.tertiary,
  textAlign: 'right',
});

export const sample = style({
  margin: 0,
  gridColumn: '1 / -1',
});

export const bar = style({
  height: vars.space[3],
  borderRadius: vars.radius.sm,
  background: vars.accent.line,
});

export const barRow = style({
  display: 'grid',
  gridTemplateColumns: '8rem minmax(0, 1fr) auto',
  alignItems: 'center',
  gap: vars.space[4],
  padding: `${vars.space[3]} ${vars.space[4]}`,
  selectors: {
    '& + &': { borderTop: `1px solid ${vars.border.subtle}` },
  },
});

export const tiles = style({
  display: 'flex',
  flexWrap: 'wrap',
  gap: vars.space[8],
});

export const tile = style({
  display: 'grid',
  placeItems: 'center',
  width: '10rem',
  height: '6rem',
  background: vars.bg.surface,
});

export const radiusTile = style({
  boxShadow: `inset 0 0 0 1px ${vars.border.control}`,
});

export const iconTile = style({
  display: 'grid',
  justifyItems: 'center',
  gap: vars.space[2],
  width: '8rem',
});

export const placeholder = style({
  ...typography.codeSmall,
  padding: `${vars.space[2]} ${vars.space[3]}`,
  borderRadius: vars.radius.sm,
  background: vars.fill.accentSoft,
  boxShadow: `inset 0 0 0 1px ${vars.accent.softEdge}`,
  color: vars.on.accentSoft,
});

export const outline = style({
  maxWidth: '40rem',
  padding: vars.space[4],
  borderRadius: vars.radius.lg,
  boxShadow: `inset 0 0 0 1px ${vars.border.default}`,
});

export const narrow = style({
  width: '18.5rem',
});

export const column = style({
  display: 'grid',
  gap: vars.space[8],
  width: '22.5rem',
});

export const wide = style({
  width: '35rem',
});

/** The width of the reading column in the page layouts. */
export const reading = style({
  width: '47.5rem',
});
