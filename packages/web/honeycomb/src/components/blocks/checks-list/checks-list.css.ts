import { typography, vars } from '@graphql-hive/design-tokens';
import { layered } from '@graphql-hive/honeycomb-primitives/styles/layered';
import { listStyles } from '@graphql-hive/honeycomb-primitives/styles/list.css';
import { resetStyles } from '@graphql-hive/honeycomb-primitives/styles/reset.css';
import { truncate } from '@graphql-hive/honeycomb-primitives/styles/truncate';
import { style } from '@vanilla-extract/css';

export const checksListStyles = {
  row: style([
    resetStyles.box,
    listStyles.rule.above,
    layered({
      position: 'relative',
      display: 'flex',
      alignItems: 'center',
      gap: vars.space[3],
      paddingBlock: vars.space[2.5],
    }),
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
    layered({ ...typography.codeSmall, ...truncate, maxWidth: '100%', color: vars.text.tertiary }),
  ]),

  status: style([resetStyles.box, layered({ display: 'flex', flex: 'none' })]),
};
