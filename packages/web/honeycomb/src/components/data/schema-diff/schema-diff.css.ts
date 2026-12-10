import { typography, vars } from '@graphql-hive/design-tokens';
import { layered } from '@graphql-hive/honeycomb-primitives/styles/layered';
import { resetStyles } from '@graphql-hive/honeycomb-primitives/styles/reset.css';
import { style } from '@vanilla-extract/css';

export const schemaDiffStyles = {
  root: style([
    resetStyles.box,
    layered({
      display: 'flex',
      flexDirection: 'column',
      minWidth: 0,
      overflow: 'hidden',
      border: `1px solid ${vars.border.subtle}`,
      borderRadius: vars.radius.md,
      backgroundColor: vars.bg.surface,
    }),
  ]),

  bar: style([
    resetStyles.box,
    layered({
      display: 'flex',
      flexWrap: 'wrap',
      alignItems: 'center',
      gap: vars.space[3],
      padding: `${vars.space[2]} ${vars.space[2]} ${vars.space[2]} ${vars.space[4]}`,
      borderBottom: `1px solid ${vars.border.subtle}`,
    }),
  ]),

  title: style([resetStyles.box, layered({ ...typography.codeSmall, color: vars.text.primary })]),

  summary: style([
    resetStyles.box,
    layered({ ...typography.bodyDense, flex: 1, minWidth: 0, color: vars.text.tertiary }),
  ]),

  notice: style([
    resetStyles.box,
    layered({
      ...typography.bodyDense,
      padding: `${vars.space[1.5]} ${vars.space[4]} ${vars.space[1.5]} ${vars.space[16]}`,
      backgroundColor: vars.bg.inset,
      color: vars.text.tertiary,
    }),
  ]),

  body: style([resetStyles.box, layered({ minWidth: 0 })]),
};
