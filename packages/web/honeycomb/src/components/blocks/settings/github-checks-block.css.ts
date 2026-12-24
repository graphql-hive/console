import { typography, vars } from '@graphql-hive/design-tokens';
import { layered } from '@graphql-hive/honeycomb-primitives/styles/layered';
import { resetStyles } from '@graphql-hive/honeycomb-primitives/styles/reset.css';
import { style } from '@vanilla-extract/css';

export const githubChecksBlockStyles = {
  names: style([
    resetStyles.box,
    layered({
      ...typography.codeSmall,
      display: 'grid',
      gridTemplateColumns: '3.75rem minmax(0, 1fr)',
      color: vars.text.secondary,
      overflowWrap: 'anywhere',
    }),
  ]),

  cell: style([resetStyles.box]),

  name: style([
    resetStyles.box,
    layered({ ...typography.codeSmall, color: vars.text.secondary, overflowWrap: 'anywhere' }),
  ]),
};
