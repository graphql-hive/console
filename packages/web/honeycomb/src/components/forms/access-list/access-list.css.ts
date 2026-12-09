import { typography, vars } from '@graphql-hive/design-tokens';
import { edge } from '@graphql-hive/honeycomb-primitives/styles/edge';
import { layered } from '@graphql-hive/honeycomb-primitives/styles/layered';
import { resetStyles } from '@graphql-hive/honeycomb-primitives/styles/reset.css';
import { truncate } from '@graphql-hive/honeycomb-primitives/styles/truncate';
import { style } from '@vanilla-extract/css';

const list = style([
  resetStyles.box,
  layered({ display: 'flex', flexDirection: 'column', minWidth: 0, listStyle: 'none' }),
]);

export const accessListStyles = {
  root: style([
    resetStyles.box,
    layered({
      display: 'flex',
      flexDirection: 'column',
      minWidth: 0,
      // The edge sits inside the box and the padding starts after it.
      padding: `calc(${vars.space[2]} + 1px)`,
      borderRadius: vars.radius.md,
      background: vars.bg.surface,
      boxShadow: edge(vars.border.default),
    }),
  ]),

  list,

  row: style([
    resetStyles.box,
    layered({
      display: 'flex',
      alignItems: 'center',
      gap: vars.space[2.5],
      minHeight: '2.5rem',
      paddingBlock: vars.space[1.5],
      paddingInline: `${vars.space[2]} ${vars.space[1]}`,
      boxShadow: `inset 0 -1px 0 ${vars.border.subtle}`,
      selectors: {
        // Read only, nothing follows the last line.
        [`${list}:last-child > &:last-child`]: { boxShadow: 'none' },
      },
    }),
  ]),

  path: style([
    resetStyles.box,
    layered({ ...typography.help, flex: 'none', maxWidth: '60%', color: vars.text.primary }),
    layered(truncate),
  ]),

  scope: style([
    resetStyles.box,
    layered({ ...typography.bodyDense, flex: 1, minWidth: 0, color: vars.text.secondary }),
    layered(truncate),
  ]),

  actions: style([resetStyles.box, layered({ display: 'flex', flex: 'none' })]),

  message: style([
    resetStyles.box,
    layered({
      ...typography.bodyDense,
      paddingBlock: vars.space[1.5],
      paddingInline: vars.space[2],
      color: vars.text.secondary,
    }),
  ]),

  footer: style([
    resetStyles.box,
    layered({
      display: 'flex',
      paddingBlock: `${vars.space[2]} ${vars.space[0.5]}`,
      paddingInlineStart: vars.space[1],
    }),
  ]),
};
