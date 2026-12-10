import { typography, vars } from '@graphql-hive/design-tokens';
import { layered } from '@graphql-hive/honeycomb-primitives/styles/layered';
import { resetStyles } from '@graphql-hive/honeycomb-primitives/styles/reset.css';
import { style } from '@vanilla-extract/css';

export const reviewThreadStyles = {
  thread: style([
    resetStyles.box,
    layered({
      display: 'flex',
      flexDirection: 'column',
      gap: vars.space[3],
      minWidth: 0,
      padding: vars.space[3],
      border: `1px solid ${vars.border.subtle}`,
      borderRadius: vars.radius.md,
      background: vars.bg.raised,
    }),
  ]),

  head: style([
    resetStyles.box,
    layered({
      display: 'flex',
      flexWrap: 'wrap',
      alignItems: 'center',
      gap: vars.space[2],
      minWidth: 0,
    }),
  ]),

  quiet: style([resetStyles.box, layered({ ...typography.label, color: vars.text.tertiary })]),
  spacer: style([resetStyles.box, layered({ flex: 1 })]),

  line: style([
    resetStyles.box,
    layered({
      ...typography.codeSmall,
      paddingBlock: vars.space[1.5],
      paddingInline: vars.space[2.5],
      borderRadius: vars.radius.sm,
      background: vars.bg.inset,
      color: vars.text.secondary,
      overflowWrap: 'anywhere',
    }),
  ]),

  actions: style([resetStyles.box, layered({ display: 'flex', gap: vars.space[2] })]),
};
