import { typography, vars } from '@graphql-hive/design-tokens';
import { style } from '@vanilla-extract/css';
import { layered } from '../../../styles/layered';
import { truncate } from '../../../styles/truncate';
import { resetStyles } from '../../../styles/reset.css';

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
