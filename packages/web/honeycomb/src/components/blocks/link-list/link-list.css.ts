import { typography, vars } from '@graphql-hive/design-tokens';
import { layered } from '@graphql-hive/honeycomb-primitives/styles/layered';
import { resetStyles } from '@graphql-hive/honeycomb-primitives/styles/reset.css';
import { truncate } from '@graphql-hive/honeycomb-primitives/styles/truncate';
import { style, styleVariants } from '@vanilla-extract/css';

export const linkListStyles = {
  row: style([
    resetStyles.box,
    layered({ position: 'relative', display: 'flex', alignItems: 'center', gap: vars.space[2] }),
  ]),

  text: style([
    resetStyles.box,
    layered({
      display: 'flex',
      flex: 1,
      flexDirection: 'column',
      alignItems: 'flex-start',
      gap: vars.space[0.5],
      minWidth: 0,
    }),
  ]),

  meta: style([
    resetStyles.box,
    layered({ ...typography.bodyDense, ...truncate, maxWidth: '100%', color: vars.text.tertiary }),
  ]),

  end: styleVariants({
    quiet: [
      resetStyles.box,
      layered({ ...typography.bodyDense, flex: 'none', color: vars.text.tertiary }),
    ],
    warning: [
      resetStyles.box,
      layered({ ...typography.bodyDense, flex: 'none', color: vars.status.warning }),
    ],
  }),
};
