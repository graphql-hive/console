import { typography, vars } from '@graphql-hive/design-tokens';
import { focusRing } from '@graphql-hive/honeycomb-primitives/styles/focus';
import { layered } from '@graphql-hive/honeycomb-primitives/styles/layered';
import { resetStyles } from '@graphql-hive/honeycomb-primitives/styles/reset.css';
import { style } from '@vanilla-extract/css';

export const fieldStyles = {
  field: style([
    resetStyles.box,
    layered({ display: 'flex', flexDirection: 'column', gap: vars.space[1.5] }),
  ]),

  label: style([resetStyles.box, layered({ ...typography.label, color: vars.text.secondary })]),

  // As tall as the label alone, so a field with a link lines up with the one beside it.
  labelRow: style([
    resetStyles.box,
    layered({
      display: 'flex',
      alignItems: 'center',
      gap: vars.space[1],
      height: typography.label.lineHeight,
    }),
  ]),

  labelHelp: style([
    resetStyles.box,
    layered({
      ...focusRing,
      display: 'flex',
      padding: 0,
      border: 0,
      borderRadius: vars.radius.xs,
      background: 'none',
      color: vars.text.tertiary,
      cursor: 'help',
    }),
  ]),

  labelLink: style([resetStyles.box, layered({ display: 'flex', marginInlineStart: 'auto' })]),

  help: style([resetStyles.box, layered({ ...typography.help, color: vars.text.tertiary })]),
  error: style([resetStyles.box, layered({ ...typography.help, color: vars.status.danger })]),
};
