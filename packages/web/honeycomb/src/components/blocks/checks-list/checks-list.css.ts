import { typography, vars } from '@graphql-hive/design-tokens';
import { layered } from '@graphql-hive/honeycomb-primitives/styles/layered';
import { listStyles } from '@graphql-hive/honeycomb-primitives/styles/list.css';
import { resetStyles } from '@graphql-hive/honeycomb-primitives/styles/reset.css';
import { truncate } from '@graphql-hive/honeycomb-primitives/styles/truncate';
import { style } from '@vanilla-extract/css';

export const checksListStyles = {
  row: style([listStyles.row, listStyles.rule.above]),

  text: listStyles.rowText,

  meta: style([
    resetStyles.box,
    layered({ ...typography.codeSmall, ...truncate, maxWidth: '100%', color: vars.text.tertiary }),
  ]),

  status: style([resetStyles.box, layered({ display: 'flex', flex: 'none' })]),
};
