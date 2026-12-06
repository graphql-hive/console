import { typography, vars } from '@graphql-hive/design-tokens';
import { style } from '@vanilla-extract/css';
import { edge } from '../styles/edge';

const page = style({
  ...typography.body,
  display: 'grid',
  gap: vars.space[6],
  padding: vars.space[8],
  color: vars.text.primary,
});

const group = style({
  display: 'grid',
  gap: vars.space[2],
});

const groupTitle = style({
  ...typography.overline,
  margin: 0,
  color: vars.text.secondary,
});

const rows = style({
  display: 'grid',
  maxWidth: '44rem',
  borderRadius: vars.radius.lg,
  background: vars.bg.surface,
  boxShadow: vars.shadow.card,
});

const row = style({
  display: 'grid',
  gridTemplateColumns: `${vars.space[10]} minmax(0, 1fr) auto`,
  alignItems: 'center',
  gap: vars.space[4],
  padding: `${vars.space[3]} ${vars.space[4]}`,
  selectors: {
    '& + &': { borderTop: `1px solid ${vars.border.subtle}` },
  },
});

const colorRows = style([rows, { maxWidth: '60rem' }]);

const colorRow = style({
  display: 'grid',
  gap: vars.space[3],
  padding: vars.space[4],
  selectors: {
    '& + &': { borderTop: `1px solid ${vars.border.subtle}` },
  },
});

const colorHead = style({
  display: 'grid',
  gridTemplateColumns: 'minmax(0, 1fr) auto',
  alignItems: 'baseline',
  gap: `${vars.space[1]} ${vars.space[4]}`,
});

const colorDescription = style({
  ...typography.bodyDense,
  gridColumn: '1 / -1',
  maxWidth: '44rem',
  margin: 0,
  color: vars.text.secondary,
});

const colorCode = style({
  ...typography.codeSmall,
  gridColumn: '1 / -1',
  color: vars.text.tertiary,
});

const colorThemes = style({
  display: 'grid',
  gridTemplateColumns: 'repeat(auto-fit, minmax(19rem, 1fr))',
  gap: vars.space[4],
});

const colorTheme = style({
  display: 'grid',
  gridTemplateColumns: `${vars.space[10]} minmax(0, 1fr)`,
  alignItems: 'start',
  gap: vars.space[3],
});

const colorFacts = style({
  ...typography.codeSmall,
  display: 'grid',
  gridTemplateColumns: 'auto minmax(0, 1fr)',
  gap: `${vars.space[0.5]} ${vars.space[3]}`,
  margin: 0,
});

const colorFactLabel = style({
  color: vars.text.tertiary,
});

const colorFact = style({
  margin: 0,
  overflowWrap: 'anywhere',
});

const swatch = style({
  width: vars.space[10],
  height: vars.space[8],
  borderRadius: vars.radius.sm,
  boxShadow: edge(vars.border.default),
});

const name = style({
  ...typography.code,
});

const value = style({
  ...typography.codeSmall,
  color: vars.text.tertiary,
  textAlign: 'right',
});

const sample = style({
  margin: 0,
  gridColumn: '1 / -1',
});

const bar = style({
  height: vars.space[3],
  borderRadius: vars.radius.sm,
  background: vars.accent.line,
});

const barRow = style({
  display: 'grid',
  gridTemplateColumns: '8rem minmax(0, 1fr) auto',
  alignItems: 'center',
  gap: vars.space[4],
  padding: `${vars.space[3]} ${vars.space[4]}`,
  selectors: {
    '& + &': { borderTop: `1px solid ${vars.border.subtle}` },
  },
});

const tiles = style({
  display: 'flex',
  flexWrap: 'wrap',
  gap: vars.space[8],
});

const tile = style({
  display: 'grid',
  placeItems: 'center',
  width: '10rem',
  height: '6rem',
  background: vars.bg.surface,
});

const radiusTile = style({
  boxShadow: edge(vars.border.control),
});

const iconTile = style({
  display: 'grid',
  justifyItems: 'center',
  gap: vars.space[2],
  width: '8rem',
});

const placeholder = style({
  ...typography.codeSmall,
  padding: `${vars.space[2]} ${vars.space[3]}`,
  borderRadius: vars.radius.sm,
  background: vars.fill.accentSoft,
  boxShadow: edge(vars.accent.softEdge),
  color: vars.on.accentSoft,
});

const outline = style({
  maxWidth: '40rem',
  padding: vars.space[4],
  borderRadius: vars.radius.lg,
  boxShadow: edge(vars.border.default),
});

const narrow = style({
  width: '18.5rem',
});

const column = style({
  display: 'grid',
  gap: vars.space[8],
  width: '22.5rem',
});

const wide = style({
  width: '35rem',
});

/** The width of the reading column in the page layouts. */
const reading = style({
  width: '47.5rem',
});

export const foundationsStyles = {
  page,
  group,
  groupTitle,
  rows,
  row,
  colorRows,
  colorRow,
  colorHead,
  colorDescription,
  colorCode,
  colorThemes,
  colorTheme,
  colorFacts,
  colorFactLabel,
  colorFact,
  swatch,
  name,
  value,
  sample,
  bar,
  barRow,
  tiles,
  tile,
  radiusTile,
  iconTile,
  placeholder,
  outline,
  narrow,
  column,
  wide,
  reading,
};
