import { typography, vars } from '@graphql-hive/design-tokens';
import { focusRing } from '@graphql-hive/honeycomb-primitives/styles/focus';
import { layered } from '@graphql-hive/honeycomb-primitives/styles/layered';
import { resetStyles } from '@graphql-hive/honeycomb-primitives/styles/reset.css';
import { style } from '@vanilla-extract/css';

// A row's columns: the span's name, its lane and its duration.
const columns = layered({
  display: 'grid',
  gridTemplateColumns: 'minmax(12rem, 19.5rem) minmax(8rem, 1fr) 4rem',
  alignItems: 'center',
  columnGap: vars.space[3],
  paddingInline: vars.space[2],
});

const row = style([
  resetStyles.box,
  columns,
  layered({
    position: 'relative',
    height: '2rem',
    borderRadius: vars.radius.sm,
    selectors: {
      '&:hover': { backgroundColor: vars.bg.hover },
      '&[data-failed]': { backgroundColor: vars.status.dangerBg },
      '&[data-selected]': {
        backgroundColor: vars.bg.selected,
        boxShadow: `inset 0 0 0 1px ${vars.accent.selectedEdge}`,
      },
    },
  }),
]);

export const tracesStyles = {
  timeline: style([
    resetStyles.box,
    layered({ display: 'flex', flexDirection: 'column', minWidth: 0 }),
  ]),

  header: style([
    resetStyles.box,
    columns,
    layered({
      paddingBlock: vars.space[1],
      paddingBlockEnd: vars.space[2],
      color: vars.text.tertiary,
      ...typography.overline,
    }),
  ]),

  ticks: style([
    resetStyles.box,
    layered({
      position: 'relative',
      height: '1rem',
      textTransform: 'none',
      ...typography.codeSmall,
    }),
  ]),

  // The first tick starts at the lane's edge and the last one ends at it. The rest are centered.
  tick: style([
    resetStyles.box,
    layered({
      position: 'absolute',
      insetBlockStart: 0,
      transform: 'translateX(-50%)',
      whiteSpace: 'nowrap',
      selectors: {
        '&:first-child': { transform: 'none' },
        '&:last-child': { transform: 'translateX(-100%)' },
      },
    }),
  ]),

  durationHead: style([resetStyles.box, layered({ textAlign: 'end' })]),

  rows: style([
    resetStyles.box,
    layered({ display: 'flex', flexDirection: 'column', margin: 0, padding: 0, listStyle: 'none' }),
  ]),

  row,

  span: style([
    resetStyles.box,
    layered({ display: 'flex', alignItems: 'center', alignSelf: 'stretch', minWidth: 0 }),
  ]),

  indent: style([
    resetStyles.box,
    layered({
      position: 'relative',
      flex: 'none',
      alignSelf: 'stretch',
      width: vars.space[4],
      selectors: {
        '&::before': {
          content: '',
          position: 'absolute',
          insetBlock: 0,
          insetInlineStart: vars.space[2],
          width: '1px',
          backgroundColor: vars.border.default,
        },
      },
    }),
  ]),

  // Over the row's own button, so the caret takes its own clicks.
  toggle: style([
    resetStyles.box,
    layered({
      ...focusRing,
      position: 'relative',
      zIndex: 1,
      display: 'grid',
      placeItems: 'center',
      flex: 'none',
      width: '1.125rem',
      height: '1.125rem',
      padding: 0,
      border: 0,
      borderRadius: vars.radius.xs,
      background: 'none',
      color: vars.text.secondary,
      cursor: 'pointer',
    }),
  ]),

  leaf: style([
    resetStyles.box,
    layered({
      display: 'grid',
      placeItems: 'center',
      flex: 'none',
      width: '1.125rem',
      selectors: {
        '&::before': {
          content: '',
          width: vars.space[1],
          height: vars.space[1],
          borderRadius: vars.radius.full,
          backgroundColor: vars.text.tertiary,
        },
      },
    }),
  ]),

  // The whole row selects the span: the button's hit area is stretched over it.
  name: style([
    resetStyles.box,
    layered({
      ...focusRing,
      minWidth: 0,
      padding: 0,
      border: 0,
      background: 'none',
      color: vars.text.primary,
      textAlign: 'start',
      overflow: 'hidden',
      textOverflow: 'ellipsis',
      whiteSpace: 'nowrap',
      cursor: 'pointer',
      ...typography.codeSmall,
      selectors: {
        '&::after': { content: '', position: 'absolute', inset: 0, borderRadius: vars.radius.sm },
      },
    }),
  ]),

  plainName: style([
    resetStyles.box,
    layered({
      minWidth: 0,
      color: vars.text.primary,
      overflow: 'hidden',
      textOverflow: 'ellipsis',
      whiteSpace: 'nowrap',
      ...typography.codeSmall,
    }),
  ]),

  tags: style([
    resetStyles.box,
    layered({
      display: 'flex',
      alignItems: 'center',
      flex: 'none',
      gap: vars.space[2],
      marginInlineStart: vars.space[2],
    }),
  ]),

  count: style([
    resetStyles.box,
    layered({
      minWidth: '1.125rem',
      paddingInline: vars.space[1],
      border: `1px solid ${vars.border.default}`,
      borderRadius: vars.radius.xs,
      backgroundColor: vars.bg.raised,
      color: vars.text.secondary,
      textAlign: 'center',
      ...typography.codeSmall,
    }),
  ]),

  lane: style([
    resetStyles.box,
    layered({
      position: 'relative',
      alignSelf: 'stretch',
      // The lines at each quarter, the last one inside the lane's edge.
      backgroundImage: `linear-gradient(to right, ${vars.border.subtle} 1px, transparent 1px), linear-gradient(to left, ${vars.border.subtle} 1px, transparent 1px)`,
      backgroundSize: '25% 100%, 100% 100%',
      backgroundRepeat: 'repeat-x, no-repeat',
    }),
  ]),

  bar: style([
    resetStyles.box,
    layered({
      position: 'absolute',
      insetBlockStart: '0.5625rem',
      height: '0.875rem',
      minWidth: '2px',
      borderRadius: '3px',
    }),
  ]),

  gateway: style([resetStyles.box, layered({ backgroundColor: vars.text.tertiary })]),

  errorAt: style([
    resetStyles.box,
    layered({
      position: 'absolute',
      insetBlock: vars.space[1],
      width: '2px',
      backgroundColor: vars.status.danger,
      selectors: {
        '&::before': {
          content: '',
          position: 'absolute',
          insetBlockStart: vars.space[1],
          insetInlineStart: '-2.5px',
          width: '7px',
          height: '7px',
          borderRadius: '1px',
          backgroundColor: vars.status.danger,
          transform: 'rotate(45deg)',
        },
      },
    }),
  ]),

  duration: style([
    resetStyles.box,
    layered({ color: vars.text.secondary, textAlign: 'end', ...typography.codeSmall }),
  ]),

  more: style([
    resetStyles.box,
    layered({
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'space-between',
      gap: vars.space[3],
      minHeight: '2.25rem',
      paddingInline: vars.space[2],
      color: vars.text.secondary,
      ...typography.help,
    }),
  ]),

  legend: style([
    resetStyles.box,
    layered({
      display: 'flex',
      flexWrap: 'wrap',
      columnGap: vars.space[4],
      rowGap: vars.space[1],
      margin: 0,
      padding: `${vars.space[3]} ${vars.space[2]} 0`,
      listStyle: 'none',
    }),
  ]),

  legendItem: style([
    resetStyles.box,
    layered({
      display: 'flex',
      alignItems: 'center',
      gap: vars.space[1.5],
      color: vars.text.secondary,
      ...typography.help,
    }),
  ]),

  swatch: style([
    resetStyles.box,
    layered({ flex: 'none', width: '0.625rem', height: vars.space[2] }),
  ]),

  error: style([
    resetStyles.box,
    layered({
      display: 'flex',
      flexDirection: 'column',
      gap: vars.space[2.5],
      padding: `${vars.space[3]} ${vars.space[3.5]}`,
      border: `1px solid ${vars.status.dangerEdge}`,
      borderRadius: vars.radius.md,
      backgroundColor: vars.status.dangerBg,
    }),
  ]),

  errorTop: style([
    resetStyles.box,
    layered({ display: 'flex', alignItems: 'center', gap: vars.space[2] }),
  ]),

  errorType: style([
    resetStyles.box,
    layered({
      flex: 1,
      minWidth: 0,
      color: vars.status.danger,
      overflowWrap: 'anywhere',
      ...typography.codeSmall,
    }),
  ]),

  errorWhen: style([
    resetStyles.box,
    layered({ flex: 'none', color: vars.text.secondary, ...typography.codeSmall }),
  ]),

  errorMessage: style([
    resetStyles.box,
    layered({ margin: 0, color: vars.text.primary, ...typography.bodyDense }),
  ]),

  stack: style([
    resetStyles.box,
    layered({
      margin: 0,
      padding: `${vars.space[2]} ${vars.space[2.5]}`,
      borderRadius: vars.radius.sm,
      backgroundColor: vars.bg.surface,
      color: vars.text.secondary,
      overflowX: 'auto',
      whiteSpace: 'pre',
      ...typography.codeSmall,
      lineHeight: '1.125rem',
    }),
  ]),

  attributes: style([
    resetStyles.box,
    layered({ display: 'flex', flexDirection: 'column', margin: 0 }),
  ]),

  attribute: style([
    resetStyles.box,
    layered({
      display: 'flex',
      flexDirection: 'column',
      gap: vars.space[0.5],
      paddingBlock: '0.4375rem',
    }),
  ]),

  attributeKey: style([
    resetStyles.box,
    layered({ color: vars.text.secondary, overflowWrap: 'anywhere', ...typography.help }),
  ]),

  attributeValue: style([
    resetStyles.box,
    layered({
      margin: 0,
      color: vars.text.primary,
      overflowWrap: 'anywhere',
      ...typography.codeSmall,
    }),
  ]),
};
