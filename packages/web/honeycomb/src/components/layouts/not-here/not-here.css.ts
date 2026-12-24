import { typography, vars } from '@graphql-hive/design-tokens';
import { layered } from '@graphql-hive/honeycomb-primitives/styles/layered';
import { resetStyles } from '@graphql-hive/honeycomb-primitives/styles/reset.css';
import { style } from '@vanilla-extract/css';

export const notHereStyles = {
  errorId: style([
    resetStyles.box,
    layered({ display: 'flex', alignItems: 'center', gap: vars.space[2], maxWidth: '100%' }),
  ]),

  errorIdLabel: style([
    resetStyles.box,
    layered({ ...typography.label, flex: 'none', color: vars.text.secondary }),
  ]),

  errorIdValue: style([
    resetStyles.box,
    layered({
      ...typography.code,
      paddingBlock: vars.space[1],
      paddingInline: vars.space[2],
      borderRadius: vars.radius.sm,
      background: vars.bg.inset,
      color: vars.text.primary,
      overflowWrap: 'anywhere',
    }),
  ]),
};
