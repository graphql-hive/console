import { typography, vars } from '@graphql-hive/design-tokens';
import { layered } from '@graphql-hive/honeycomb-primitives/styles/layered';
import { resetStyles } from '@graphql-hive/honeycomb-primitives/styles/reset.css';
import { truncate } from '@graphql-hive/honeycomb-primitives/styles/truncate';
import { style } from '@vanilla-extract/css';

export const operationListStyles = {
  list: style([
    resetStyles.box,
    layered({ display: 'flex', flexDirection: 'column', minWidth: 0 }),
  ]),

  row: style([
    resetStyles.box,
    layered({
      ...typography.codeSmall,
      display: 'flex',
      alignItems: 'center',
      gap: vars.space[2],
      paddingBlock: vars.space[1.5],
    }),
  ]),

  hash: style([resetStyles.box, layered({ flex: 'none', color: vars.text.tertiary })]),

  name: style([resetStyles.box, layered({ ...truncate, flex: 1, color: vars.text.primary })]),

  requests: style([resetStyles.box, layered({ flex: 'none', color: vars.text.primary })]),

  share: style([
    resetStyles.box,
    layered({ flex: 'none', width: '2.75rem', color: vars.text.tertiary, textAlign: 'end' }),
  ]),
};
