import { typography, vars } from '@graphql-hive/design-tokens';
import { layered } from '@graphql-hive/honeycomb-primitives/styles/layered';
import { resetStyles } from '@graphql-hive/honeycomb-primitives/styles/reset.css';
import { style } from '@vanilla-extract/css';

export const cdnStyles = {
  start: style([resetStyles.box, layered({ display: 'flex' })]),
  actions: style([
    resetStyles.box,
    layered({ display: 'flex', justifyContent: 'flex-end', gap: vars.space[1] }),
  ]),
  noteText: style([
    resetStyles.box,
    layered({ ...typography.bodyDense, color: vars.text.secondary }),
  ]),
  // A URL to read and copy whole, so it breaks anywhere.
  noteCode: style([
    resetStyles.box,
    layered({
      ...typography.codeSmall,
      paddingBlock: vars.space[2],
      paddingInline: vars.space[2.5],
      border: `1px solid ${vars.border.subtle}`,
      borderRadius: vars.radius.sm,
      backgroundColor: vars.bg.surface,
      color: vars.text.primary,
      overflowWrap: 'anywhere',
    }),
  ]),
};
