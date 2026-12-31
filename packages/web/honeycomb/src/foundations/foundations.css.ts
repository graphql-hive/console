import { typography, vars } from '@graphql-hive/design-tokens';
import { edge } from '@graphql-hive/honeycomb-primitives/styles/edge';
import { style } from '@vanilla-extract/css';

const rows = style({
  display: 'grid',
  maxWidth: '44rem',
  borderRadius: vars.radius.lg,
  background: vars.bg.surface,
  boxShadow: vars.shadow.card,
});

export const foundationsStyles = {
  page: style({
    ...typography.body,
    display: 'grid',
    gap: vars.space[6],
    padding: vars.space[8],
    color: vars.text.primary,
  }),

  group: style({
    display: 'grid',
    gap: vars.space[2],
  }),

  groupTitle: style({
    ...typography.overline,
    margin: 0,
    color: vars.text.secondary,
  }),

  rows,

  row: style({
    display: 'grid',
    gridTemplateColumns: `${vars.space[10]} minmax(0, 1fr) auto`,
    alignItems: 'center',
    gap: vars.space[4],
    padding: `${vars.space[3]} ${vars.space[4]}`,
    selectors: {
      '& + &': { borderTop: `1px solid ${vars.border.subtle}` },
    },
  }),

  colorRows: style([rows, { maxWidth: '60rem' }]),

  colorRow: style({
    display: 'grid',
    gap: vars.space[3],
    padding: vars.space[4],
    selectors: {
      '& + &': { borderTop: `1px solid ${vars.border.subtle}` },
    },
  }),

  colorHead: style({
    display: 'grid',
    gridTemplateColumns: 'minmax(0, 1fr) auto',
    alignItems: 'baseline',
    gap: `${vars.space[1]} ${vars.space[4]}`,
  }),

  colorDescription: style({
    ...typography.bodyDense,
    gridColumn: '1 / -1',
    maxWidth: '44rem',
    margin: 0,
    color: vars.text.secondary,
  }),

  colorCode: style({
    ...typography.codeSmall,
    gridColumn: '1 / -1',
    color: vars.text.tertiary,
  }),

  colorThemes: style({
    display: 'grid',
    gridTemplateColumns: 'repeat(auto-fit, minmax(19rem, 1fr))',
    gap: vars.space[4],
  }),

  colorTheme: style({
    display: 'grid',
    gridTemplateColumns: `${vars.space[10]} minmax(0, 1fr)`,
    alignItems: 'start',
    gap: vars.space[3],
  }),

  colorFacts: style({
    ...typography.codeSmall,
    display: 'grid',
    gridTemplateColumns: 'auto minmax(0, 1fr)',
    gap: `${vars.space[0.5]} ${vars.space[3]}`,
    margin: 0,
  }),

  colorFactLabel: style({
    color: vars.text.tertiary,
  }),

  colorFact: style({
    margin: 0,
    overflowWrap: 'anywhere',
  }),

  swatch: style({
    width: vars.space[10],
    height: vars.space[8],
    borderRadius: vars.radius.sm,
    boxShadow: edge(vars.border.default),
  }),

  name: style({
    ...typography.code,
  }),

  value: style({
    ...typography.codeSmall,
    color: vars.text.tertiary,
    textAlign: 'right',
  }),

  sample: style({
    margin: 0,
    gridColumn: '1 / -1',
  }),

  bar: style({
    height: vars.space[3],
    borderRadius: vars.radius.sm,
    background: vars.accent.line,
  }),

  barRow: style({
    display: 'grid',
    gridTemplateColumns: '8rem minmax(0, 1fr) auto',
    alignItems: 'center',
    gap: vars.space[4],
    padding: `${vars.space[3]} ${vars.space[4]}`,
    selectors: {
      '& + &': { borderTop: `1px solid ${vars.border.subtle}` },
    },
  }),

  tiles: style({
    display: 'flex',
    flexWrap: 'wrap',
    gap: vars.space[8],
  }),

  tile: style({
    display: 'grid',
    placeItems: 'center',
    width: '10rem',
    height: '6rem',
    background: vars.bg.surface,
  }),

  radiusTile: style({
    boxShadow: edge(vars.border.control),
  }),

  iconTile: style({
    display: 'grid',
    justifyItems: 'center',
    gap: vars.space[2],
    width: '8rem',
  }),

  placeholder: style({
    ...typography.codeSmall,
    padding: `${vars.space[2]} ${vars.space[3]}`,
    borderRadius: vars.radius.sm,
    background: vars.fill.accentSoft,
    boxShadow: edge(vars.accent.softEdge),
    color: vars.on.accentSoft,
  }),

  outline: style({
    maxWidth: '40rem',
    padding: vars.space[4],
    borderRadius: vars.radius.lg,
    boxShadow: edge(vars.border.default),
  }),

  narrow: style({
    width: '18.5rem',
  }),

  column: style({
    display: 'grid',
    gap: vars.space[8],
    width: '22.5rem',
  }),

  wide: style({
    width: '35rem',
  }),

  /** The width of the reading column in the page layouts. */
  reading: style({
    width: '47.5rem',
  }),
};
