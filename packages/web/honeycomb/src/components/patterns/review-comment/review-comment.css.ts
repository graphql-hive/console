import { typography, vars } from '@graphql-hive/design-tokens';
import { layered } from '@graphql-hive/honeycomb-primitives/styles/layered';
import { resetStyles } from '@graphql-hive/honeycomb-primitives/styles/reset.css';
import { style } from '@vanilla-extract/css';

export const reviewCommentStyles = {
  comment: style([
    resetStyles.box,
    layered({ display: 'flex', alignItems: 'flex-start', gap: vars.space[2.5] }),
  ]),

  text: style([
    resetStyles.box,
    layered({
      display: 'flex',
      flex: 1,
      flexDirection: 'column',
      gap: vars.space[0.5],
      minWidth: 0,
    }),
  ]),

  meta: style([
    resetStyles.box,
    layered({ display: 'flex', flexWrap: 'wrap', alignItems: 'center', columnGap: vars.space[2] }),
  ]),

  author: style([resetStyles.box, layered({ ...typography.label, color: vars.text.primary })]),

  time: style([resetStyles.box, layered({ ...typography.label, color: vars.text.tertiary })]),

  body: style([
    resetStyles.box,
    layered({
      ...typography.bodyDense,
      margin: 0,
      overflowWrap: 'anywhere',
      whiteSpace: 'pre-wrap',
      color: vars.text.primary,
    }),
  ]),
};
