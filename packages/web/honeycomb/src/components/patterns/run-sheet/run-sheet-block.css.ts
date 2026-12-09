import { typography, vars } from '@graphql-hive/design-tokens';
import { focusRing } from '@graphql-hive/honeycomb-primitives/styles/focus';
import { layered } from '@graphql-hive/honeycomb-primitives/styles/layered';
import { resetStyles } from '@graphql-hive/honeycomb-primitives/styles/reset.css';
import { style } from '@vanilla-extract/css';

export const runSheetBlockStyles = {
  root: style([
    resetStyles.box,
    layered({ display: 'flex', flexDirection: 'column', gap: vars.space[2], minWidth: 0 }),
  ]),

  label: style([
    resetStyles.box,
    layered({ ...typography.overline, textTransform: 'uppercase', color: vars.text.tertiary }),
  ]),

  // Figma draws no hover or focus for the head: the focus ring is a stand-in.
  head: style([
    resetStyles.box,
    layered({
      ...focusRing,
      display: 'flex',
      alignItems: 'center',
      alignSelf: 'flex-start',
      gap: vars.space[1],
      padding: 0,
      border: 0,
      borderRadius: vars.radius.xs,
      background: 'none',
      cursor: 'pointer',
    }),
  ]),

  // Figma draws no focused editor: the ring is a stand-in, the same as a field's.
  editable: style(
    layered({
      outline: '2px solid transparent',
      outlineOffset: '1px',
      selectors: { '&:focus-within': { outlineColor: vars.focus.ring } },
    }),
  ),

  caret: style([resetStyles.box, layered({ display: 'flex', color: vars.text.secondary })]),

  scroll: style([resetStyles.box, layered({ maxHeight: '12.875rem', overflowY: 'auto' })]),
};
