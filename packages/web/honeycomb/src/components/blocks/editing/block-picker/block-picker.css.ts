import { typography, vars } from '@graphql-hive/design-tokens';
import { edge } from '@graphql-hive/honeycomb-primitives/styles/edge';
import { layered } from '@graphql-hive/honeycomb-primitives/styles/layered';
import { transition } from '@graphql-hive/honeycomb-primitives/styles/motion';
import { resetStyles } from '@graphql-hive/honeycomb-primitives/styles/reset.css';
import { style } from '@vanilla-extract/css';

const column = { display: 'flex', flexDirection: 'column' } as const;

export const blockPickerStyles = {
  // Figma draws the panel 1011px wide: a 340px list, a 1px rule and a 670px side.
  panel: style([
    resetStyles.box,
    layered({ ...column, width: '63.1875rem', maxWidth: '100%', containerType: 'inline-size' }),
  ]),

  top: style([
    resetStyles.box,
    layered({
      display: 'flex',
      flexWrap: 'wrap',
      alignItems: 'center',
      justifyContent: 'space-between',
      gap: vars.space[4],
      paddingBlock: vars.space[3],
      paddingInline: `${vars.space[4]} ${vars.space[3]}`,
      borderBottom: `1px solid ${vars.border.default}`,
    }),
  ]),

  title: style([
    resetStyles.box,
    layered({ ...typography.heading, color: vars.text.primary, overflowWrap: 'anywhere' }),
  ]),

  body: style([
    resetStyles.box,
    layered({
      display: 'flex',
      height: '32.5rem',
      minHeight: 0,
      // Too narrow for both, the list goes over the side and each takes what it needs.
      '@container': {
        '(max-width: 45rem)': { flexDirection: 'column', height: 'auto' },
      },
    }),
  ]),

  listScroll: style(
    layered({
      flex: 'none',
      width: '21.25rem',
      borderInlineEnd: `1px solid ${vars.border.subtle}`,
      '@container': {
        '(max-width: 45rem)': {
          width: 'auto',
          maxHeight: '16rem',
          borderInlineEnd: 0,
          borderBottom: `1px solid ${vars.border.subtle}`,
        },
      },
    }),
  ),

  list: style([
    resetStyles.box,
    layered({ ...column, gap: vars.space[0.5], padding: vars.space[2] }),
  ]),

  group: style([resetStyles.box, layered({ ...column, gap: vars.space[0.5] })]),

  /** On top of the Menu's row: the chosen block keeps the selected look, whatever the pointer is on. */
  row: style(
    layered({
      cursor: 'pointer',
      // Room around a row the arrow keys scroll to, so it never sits against the edge.
      scrollMarginBlock: vars.space[2],
      ...transition('background-color', 'box-shadow'),
      selectors: {
        '&:hover': { background: vars.bg.hover },
        '&[aria-selected="true"]': {
          background: vars.bg.selected,
          boxShadow: edge(vars.accent.selectedEdge),
        },
        '&[data-disabled]': { background: 'none', cursor: 'default' },
      },
    }),
  ),

  side: style([
    resetStyles.box,
    layered({
      ...column,
      flex: 1,
      gap: vars.space[5],
      minWidth: 0,
      paddingBlock: vars.space[4],
      paddingInline: vars.space[5],
      background: vars.bg.inset,
      overflow: 'auto',
    }),
  ]),

  settings: style([
    resetStyles.box,
    layered({ display: 'flex', flexWrap: 'wrap', alignItems: 'end', gap: vars.space[4] }),
  ]),

  // Figma draws the target 260px wide.
  target: style([resetStyles.box, layered({ flex: 'none', width: '16.25rem', maxWidth: '100%' })]),

  note: style([resetStyles.box, layered({ ...typography.bodyDense, color: vars.text.tertiary })]),

  previewLabel: style([
    resetStyles.box,
    layered({ ...typography.overline, color: vars.text.tertiary }),
  ]),

  /** Takes the room that is left, so the buttons sit at the bottom. */
  preview: style([resetStyles.box, layered({ flex: 1, minWidth: 0, minHeight: 0 })]),

  actions: style([
    resetStyles.box,
    layered({ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: vars.space[2] }),
  ]),

  placement: style([
    resetStyles.box,
    layered({ ...typography.bodyDense, flex: 1, minWidth: 0, color: vars.text.tertiary }),
  ]),
};
