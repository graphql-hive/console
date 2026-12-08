import { typography, vars } from '@graphql-hive/design-tokens';
import { focusRing } from '@graphql-hive/honeycomb-primitives/styles/focus';
import { layered } from '@graphql-hive/honeycomb-primitives/styles/layered';
import { transition } from '@graphql-hive/honeycomb-primitives/styles/motion';
import { resetStyles } from '@graphql-hive/honeycomb-primitives/styles/reset.css';
import { style } from '@vanilla-extract/css';

const column = { display: 'flex', flexDirection: 'column' } as const;

const savedRow = {
  display: 'flex',
  alignItems: 'center',
  alignSelf: 'stretch',
  gap: vars.space[3],
  minWidth: 0,
  paddingBlock: vars.space[1.5],
  paddingInline: vars.space[2.5],
  borderRadius: vars.radius.md,
} as const;

export const blockEditorStyles = {
  // Figma draws the panel 400px wide.
  panel: style([resetStyles.box, layered({ ...column, width: '25rem', maxWidth: '100%' })]),

  top: style([
    resetStyles.box,
    layered({
      ...column,
      gap: vars.space[0.5],
      paddingBlock: `${vars.space[3.5]} ${vars.space[2.5]}`,
      paddingInline: vars.space[4],
    }),
  ]),

  title: style([
    resetStyles.box,
    layered({ ...typography.heading, color: vars.text.primary, overflowWrap: 'anywhere' }),
  ]),

  subtitle: style([
    resetStyles.box,
    layered({ ...typography.bodyDense, color: vars.text.tertiary }),
  ]),

  body: style([
    resetStyles.box,
    layered({
      ...column,
      gap: vars.space[4],
      paddingBlock: `${vars.space[3]} ${vars.space[4]}`,
      paddingInline: vars.space[4],
    }),
  ]),

  /** A label, its segmented control, and what the choice shows under it. */
  choice: style([
    resetStyles.box,
    layered({ ...column, alignItems: 'start', gap: vars.space[1.5], minWidth: 0 }),
  ]),

  label: style([resetStyles.box, layered({ ...typography.label, color: vars.text.primary })]),

  /** A two-line menu row that isn't pressed: it only says which saved filter is in use. */
  saved: style([resetStyles.box, layered(savedRow)]),

  /** The same row as a button that opens the saved filters to pick another. */
  savedButton: style([
    resetStyles.box,
    layered({
      ...savedRow,
      ...focusRing,
      ...transition('background-color'),
      textAlign: 'start',
      cursor: 'pointer',
      selectors: {
        ...focusRing.selectors,
        '&:hover, &[data-popup-open]': { background: vars.bg.hover },
      },
    }),
  ]),

  /** A label with its switch at the end of the row. */
  switch: style([
    resetStyles.box,
    layered({
      display: 'flex',
      alignSelf: 'stretch',
      alignItems: 'center',
      justifyContent: 'space-between',
      gap: vars.space[3],
    }),
  ]),

  hint: style([resetStyles.box, layered({ ...typography.bodyDense, color: vars.text.tertiary })]),

  actions: style([
    resetStyles.box,
    layered({
      display: 'flex',
      flexWrap: 'wrap',
      alignItems: 'center',
      gap: vars.space[2],
      paddingBlock: `${vars.space[2.5]} ${vars.space[3]}`,
      paddingInline: `${vars.space[4]} ${vars.space[3]}`,
    }),
  ]),

  spacer: style([resetStyles.box, layered({ flex: 1 })]),
};
