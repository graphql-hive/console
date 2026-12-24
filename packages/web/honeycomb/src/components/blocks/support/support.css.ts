import { vars } from '@graphql-hive/design-tokens';
import { layered } from '@graphql-hive/honeycomb-primitives/styles/layered';
import { resetStyles } from '@graphql-hive/honeycomb-primitives/styles/reset.css';
import { style } from '@vanilla-extract/css';

const column = { display: 'flex', flexDirection: 'column', minWidth: 0 } as const;

export const supportStyles = {
  message: style([resetStyles.box, layered({ maxWidth: '35rem', paddingBlock: vars.space[4] })]),

  thread: style([
    resetStyles.box,
    layered({
      ...column,
      gap: vars.space[6],
      paddingBlock: vars.space[2],
      paddingInline: vars.space[1],
    }),
  ]),
};
