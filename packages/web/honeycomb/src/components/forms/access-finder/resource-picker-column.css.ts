import { typography, vars } from '@graphql-hive/design-tokens';
import { focusRing } from '@graphql-hive/honeycomb-primitives/styles/focus';
import { layered } from '@graphql-hive/honeycomb-primitives/styles/layered';
import { resetStyles } from '@graphql-hive/honeycomb-primitives/styles/reset.css';
import { truncate } from '@graphql-hive/honeycomb-primitives/styles/truncate';
import { style, styleVariants } from '@vanilla-extract/css';

const section = style([
  resetStyles.box,
  layered({
    ...focusRing,
    ...typography.bodyDense,
    display: 'flex',
    flex: 'none',
    alignItems: 'center',
    gap: vars.space[1.5],
    width: '100%',
    padding: vars.space[1.5],
    paddingInlineStart: vars.space[2.5],
    border: 0,
    background: 'none',
    color: vars.text.secondary,
    cursor: 'pointer',
    textAlign: 'start',
    selectors: {
      ...focusRing.selectors,
      '&:hover': { color: vars.text.primary },
    },
  }),
]);

const messageRow = style([
  resetStyles.box,
  layered({
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'flex-start',
    gap: vars.space[2],
    paddingBlockStart: vars.space[1],
    paddingInline: `${vars.space[2.5]} ${vars.space[1.5]}`,
  }),
]);

export const resourcePickerColumnStyles = {
  column: style([
    resetStyles.box,
    layered({
      display: 'flex',
      flexDirection: 'column',
      gap: vars.space[0.5],
      minWidth: 0,
      minHeight: 0,
      height: '100%',
      paddingBlock: vars.space[2],
      paddingInline: vars.space[1.5],
    }),
  ]),

  section: styleVariants({
    above: [section, layered({ borderBlockEnd: `1px solid ${vars.border.subtle}` })],
    below: [section, layered({ borderBlockStart: `1px solid ${vars.border.subtle}` })],
  }),

  sectionLabel: style([resetStyles.box, layered(truncate)]),

  head: style([
    resetStyles.box,
    layered({
      display: 'flex',
      flex: 'none',
      alignItems: 'center',
      gap: vars.space[1.5],
      paddingBlock: `${vars.space[1]} ${vars.space[1.5]}`,
      paddingInline: `${vars.space[2.5]} ${vars.space[1.5]}`,
    }),
  ]),

  title: style([resetStyles.box, layered({ ...typography.overline, color: vars.text.secondary })]),

  count: style([resetStyles.box, layered({ ...typography.overline, color: vars.text.tertiary })]),

  scroll: style(layered({ flex: 1, minHeight: 0 })),

  body: style([
    resetStyles.box,
    layered({ display: 'flex', flexDirection: 'column', gap: vars.space[0.5], outline: 0 }),
  ]),

  messageRow,

  message: style([
    resetStyles.box,
    layered({ ...typography.bodyDense, margin: 0, color: vars.text.secondary }),
  ]),

  // Figma draws the field at rest only. What is typed is in the primary text color until it draws more.
  add: style([
    resetStyles.box,
    layered({
      display: 'flex',
      flex: 'none',
      alignItems: 'center',
      gap: vars.space[2],
      marginBlockStart: vars.space[0.5],
      padding: vars.space[1.5],
      paddingInlineStart: vars.space[2.5],
      borderRadius: vars.radius.md,
      color: vars.text.tertiary,
      selectors: {
        '&:focus-within': { outline: `2px solid ${vars.focus.ring}`, outlineOffset: '-2px' },
      },
    }),
  ]),

  addInput: style([
    resetStyles.box,
    layered({
      ...typography.bodyDense,
      flex: 1,
      minWidth: 0,
      padding: 0,
      border: 0,
      outline: 0,
      background: 'none',
      color: vars.text.primary,
      selectors: { '&::placeholder': { color: vars.text.tertiary } },
    }),
  ]),

  addError: style([
    resetStyles.box,
    layered({
      ...typography.bodyDense,
      margin: 0,
      paddingInline: `${vars.space[2.5]} ${vars.space[1.5]}`,
      color: vars.status.danger,
    }),
  ]),

  skeletonRow: style([
    resetStyles.box,
    layered({
      display: 'flex',
      alignItems: 'center',
      gap: vars.space[3],
      height: vars.space[8],
      paddingInline: vars.space[2.5],
    }),
  ]),

  skeletonLead: style([
    resetStyles.box,
    layered({
      flex: 'none',
      width: '1rem',
      height: '1rem',
      borderRadius: vars.radius.full,
      background: vars.bg.track,
    }),
  ]),

  skeletonBar: styleVariants({ long: '100%', medium: '86%', short: '72%' }, width => [
    resetStyles.box,
    layered({
      width,
      height: '0.625rem',
      borderRadius: vars.radius.xs,
      background: vars.bg.track,
    }),
  ]),

  skeletonText: style([resetStyles.box, layered({ flex: 1, minWidth: 0 })]),
};
