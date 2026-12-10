import { typography, vars } from '@graphql-hive/design-tokens';
import { layered } from '@graphql-hive/honeycomb-primitives/styles/layered';
import { resetStyles } from '@graphql-hive/honeycomb-primitives/styles/reset.css';
import { style } from '@vanilla-extract/css';

export const runResultPopoverStyles = {
  root: style([
    resetStyles.box,
    layered({
      display: 'flex',
      flexDirection: 'column',
      gap: vars.space[2.5],
      width: '21.25rem',
      paddingBlock: vars.space[3.5],
      paddingInline: vars.space[4],
    }),
  ]),

  note: style([resetStyles.box, layered({ ...typography.bodyDense, color: vars.text.secondary })]),

  link: style([resetStyles.box, layered({ display: 'flex' })]),
};
